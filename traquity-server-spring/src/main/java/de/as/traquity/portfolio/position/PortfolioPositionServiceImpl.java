package de.as.traquity.portfolio.position;

import static de.as.traquity.common.arithmetic.MathFunctions.ratioOf;
import static de.as.traquity.common.arithmetic.MathFunctions.shareOf;
import static de.as.traquity.portfolio.transaction.api.model.TransactionTypeDto.BUY;
import static de.as.traquity.portfolio.transaction.api.model.TransactionTypeDto.SELL;
import static java.math.BigDecimal.ZERO;

import de.as.traquity.common.error.BadRequestException;
import de.as.traquity.common.error.NotFoundException;
import de.as.traquity.configuration.securitygroup.SecurityGroup;
import de.as.traquity.configuration.securitygroup.SecurityGroupService;
import de.as.traquity.exchangerates.OutdatedExchangeRateException;
import de.as.traquity.portfolio.Portfolio;
import de.as.traquity.portfolio.PortfolioService;
import de.as.traquity.portfolio.transaction.Transaction;
import de.as.traquity.portfolio.transaction.TransactionService;
import de.as.traquity.price.security.historical.HistoricalSecurityPriceService;
import de.as.traquity.security.SecurityService;
import java.math.BigDecimal;
import java.math.MathContext;
import java.time.Clock;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Deque;
import java.util.HashMap;
import java.util.LinkedList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.BiFunction;
import java.util.stream.Collectors;
import lombok.AllArgsConstructor;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
class PortfolioPositionServiceImpl implements PortfolioPositionService {

  private final PortfolioService portfolioService;
  private final TransactionService transactionService;
  private final HistoricalSecurityPriceService historicalSecurityPriceService;
  private final SecurityService securityService;
  private final SecurityGroupService securityGroupService;
  private final Clock clock;
  private final MathContext mathContext;

  @Override
  public PortfolioComposition getPortfolioPositions(Set<Long> portfolioIds, boolean consolidateSecurityGroups)
      throws BadRequestException {
    List<Portfolio> portfolios = new ArrayList<>(portfolioIds.size());
    for (Long id : portfolioIds) {
      try {
        portfolios.add(portfolioService.getPortfolio(id));
      } catch (NotFoundException e) {
        throw new BadRequestException();
      }
    }

    Set<String> currencies = portfolios.stream().map(Portfolio::getCurrency).collect(Collectors.toSet());
    if (currencies.size() != 1) {
      throw new BadRequestException();
    }

    Map<PositionKey, PortfolioPosition> positionsById = new HashMap<>();
    List<PortfolioPosition> portfolioPositions;
    PortfolioPosition existing;
    for (long id : portfolioIds) {
      portfolioPositions = getPortfolioPositions(id, false).getPositions();
      for (PortfolioPosition position : portfolioPositions) {
        if (positionsById.containsKey(position.getPositionKey())) {
          existing = positionsById.get(position.getPositionKey());
          existing.setCount(existing.getCount().add(position.getCount(), mathContext));
          existing.setPurchaseValueAbsolute(existing.getPurchaseValueAbsolute().add(position.getPurchaseValueAbsolute(), mathContext));
          existing.setCurrentSizeAbsolute(existing.getCurrentSizeAbsolute().add(position.getCurrentSizeAbsolute(),
              mathContext));
          existing.setPerformanceAbsolute(existing.getCurrentSizeAbsolute().subtract(existing.getPurchaseValueAbsolute(),
              mathContext));
          setPerformanceRelative(existing);
        } else {
          positionsById.put(position.getPositionKey(), position);
        }
      }
    }

    List<PortfolioPosition> consolidatedPortfolioPositions = new ArrayList<>(positionsById.size());
    BigDecimal sumPurchaseValue = ZERO;
    BigDecimal sumCurrentSize = ZERO;
    for (PortfolioPosition position : positionsById.values()) {
      consolidatedPortfolioPositions.add(position);
      sumPurchaseValue = sumPurchaseValue.add(position.getPurchaseValueAbsolute(), mathContext);
      sumCurrentSize = sumCurrentSize.add(position.getCurrentSizeAbsolute(), mathContext);
    }
    for (PortfolioPosition position : consolidatedPortfolioPositions) {
      position.setCurrentSizeRelative(shareOf(position.getCurrentSizeAbsolute(), sumCurrentSize, mathContext));
      position.setPurchaseValueRelative(shareOf(position.getPurchaseValueAbsolute(), sumPurchaseValue, mathContext));
    }

    if (consolidateSecurityGroups) {
      consolidatedPortfolioPositions = consolidatePortfolioPositions(consolidatedPortfolioPositions);
    } else {
      setDisplayNames(consolidatedPortfolioPositions);
    }

    consolidatedPortfolioPositions.sort(Collections.reverseOrder());
    PortfolioComposition portfolioComposition = toPortfolioComposition(consolidatedPortfolioPositions);
    portfolioComposition.setCurrency(portfolios.getFirst().getCurrency());
    return portfolioComposition;
  }

  @Override
  public PortfolioComposition getPortfolioPositions(Long portfolioId, boolean consolidateSecurityGroups) throws BadRequestException {
    Portfolio portfolio;

    try {
      portfolio = portfolioService.getPortfolio(portfolioId);
    } catch (NotFoundException e) {
      throw new BadRequestException();
    }

    /*
     * size of the queue is the number of fractional shares measured in thousandths
     * e.g. 1.5 shares are represented as 1500 entries
     * each entry represents the price at which the share was bought
     *
     */
    Map<Long, Deque<ShareBatch>> fractionalSharesBySecurityId = new HashMap<>();
    List<Transaction> transactions = transactionService.getTransactions(Set.of(portfolioId), Set.of(BUY, SELL));
    Deque<ShareBatch> shareBatches;
    BigDecimal shares;
    BigDecimal pricePerShare;
    ShareBatch shareBatch;

    for (Transaction transaction : transactions) {
      if (!fractionalSharesBySecurityId.containsKey(transaction.getSecurityId())) {
        fractionalSharesBySecurityId.put(transaction.getSecurityId(), new LinkedList<>());
      }

      shareBatches = fractionalSharesBySecurityId.get(transaction.getSecurityId());
      shares = transaction.getCountForArithmeticOperations();
      pricePerShare = transaction.getGrossValue().divide(shares, mathContext);

      if (transaction.getTransactionType() == BUY) {
        shareBatches.addLast(new ShareBatch(shares, pricePerShare));
      } else if (transaction.getTransactionType() == SELL) {
        while (shares.compareTo(ZERO) > 0 && !shareBatches.isEmpty()) {
          shareBatch = shareBatches.peekFirst();

          if (shareBatch.remainingShares.compareTo(shares) <= 0) {
            shares = shares.subtract(shareBatch.remainingShares, mathContext);
            shareBatches.removeFirst();
          } else {
            shareBatch.remainingShares = shareBatch.remainingShares.subtract(shares, mathContext);
            shares = ZERO;
          }
        }
      }
    }

    List<PortfolioPosition> portfolioPositions = new LinkedList<>();
    PortfolioPosition portfolioPosition;
    BigDecimal latestPrice;
    BigDecimal sumPurchaseValue = ZERO;
    BigDecimal sumCurrentSize = ZERO;

    for (Map.Entry<Long, Deque<ShareBatch>> entry : fractionalSharesBySecurityId.entrySet()) {
      if (entry.getValue().isEmpty()) {
        continue;
      }
      try {
        latestPrice = historicalSecurityPriceService.getLatestPrice(entry.getKey(), portfolio.getCurrency()).getPrice();
      } catch (NotFoundException e) {
        latestPrice = null;
      } catch (OutdatedExchangeRateException e) {
        latestPrice = e.getConversionResult();
      }
      portfolioPosition = getPosition(entry.getValue(), portfolioId, entry.getKey(), latestPrice);
      portfolioPositions.add(portfolioPosition);
      sumPurchaseValue = sumPurchaseValue.add(portfolioPosition.getPurchaseValueAbsolute(), mathContext);
      sumCurrentSize = sumCurrentSize.add(portfolioPosition.getCurrentSizeAbsolute(), mathContext);
    }

    for (PortfolioPosition position : portfolioPositions) {
      position.setCurrentSizeRelative(shareOf(position.getCurrentSizeAbsolute(), sumCurrentSize, mathContext));
      position.setPurchaseValueRelative(shareOf(position.getPurchaseValueAbsolute(), sumPurchaseValue, mathContext));
    }

    if (consolidateSecurityGroups) {
      portfolioPositions = consolidatePortfolioPositions(portfolioPositions);
    } else {
      setDisplayNames(portfolioPositions);
    }
    portfolioPositions.sort(Collections.reverseOrder());
    PortfolioComposition portfolioComposition = toPortfolioComposition(portfolioPositions);
    portfolioComposition.setCurrency(portfolio.getCurrency());
    return portfolioComposition;
  }

  @Override
  public List<Lot> getLots(long portfolioId, long securityId) throws NotFoundException {
    List<Transaction> transactions = transactionService.getTransactions(Set.of(portfolioId),
        Set.of(securityId),
        Set.of(BUY, SELL));
    if (transactions.isEmpty()) {
      return new LinkedList<>();
    }

    List<Lot> lots = new ArrayList<>(transactions.size());

    for (Transaction transaction : transactions) {
      if (transaction.getTransactionType() == BUY) {
        Lot.add(lots, transaction, clock);
      } else {
        Lot.subtract(lots, transaction, mathContext);
      }
    }

    String currency = portfolioService.getPortfolio(portfolioId).getCurrency();
    for (Lot lot : lots) {
      lot.setCurrency(currency);
    }
    BigDecimal latestPrice;
    try {
      latestPrice = historicalSecurityPriceService.getLatestPrice(securityId, currency).getPrice();
    } catch (NotFoundException e) {
      latestPrice = null;
    } catch (OutdatedExchangeRateException e) {
      latestPrice = e.getConversionResult();
    }

    Lot.calculatePerformance(lots, latestPrice, mathContext, clock);
    return lots;
  }

  private PortfolioPosition getPosition(Deque<ShareBatch> fractionalShares, long portfolioId, long securityId,
                                    BigDecimal currentPrice) {
    BigDecimal count = ZERO;
    BigDecimal purchaseValue = ZERO;
    ShareBatch shareBatch;
    BigDecimal partialSum;

    while (!fractionalShares.isEmpty()) {
      shareBatch = fractionalShares.pollFirst();

      partialSum = shareBatch.remainingShares.multiply(shareBatch.pricePerShare, mathContext);
      purchaseValue = purchaseValue.add(partialSum, mathContext);
      count = count.add(shareBatch.remainingShares, mathContext);
    }

    BigDecimal absoluteSize;

    if (currentPrice != null) {
      absoluteSize = count.multiply(currentPrice, mathContext);
    } else {
      absoluteSize = purchaseValue;
    }

    BigDecimal performanceAbsolute = absoluteSize.subtract(purchaseValue, mathContext);
    PortfolioPosition portfolioPosition = new PortfolioPosition();
    portfolioPosition.setSecurityIds(List.of(securityId));
    portfolioPosition.setCount(count);
    portfolioPosition.setPurchaseValueAbsolute(purchaseValue);
    portfolioPosition.setCurrentSizeAbsolute(absoluteSize);
    portfolioPosition.setPerformanceAbsolute(performanceAbsolute);
    setPerformanceRelative(portfolioPosition);
    return portfolioPosition;
  }

  private void setPerformanceRelative(PortfolioPosition portfolioPosition) {
    portfolioPosition.setPerformanceRelative(
        ratioOf(portfolioPosition.getPerformanceAbsolute(), portfolioPosition.getPurchaseValueAbsolute(), mathContext));
  }

  private void setDisplayNames(List<PortfolioPosition> portfolioPositions) {
    Set<Long> securityIds = portfolioPositions.stream().map(p -> p.getSecurityIds().getFirst()).collect(Collectors.toSet());
    Map<Long, String> securityNames = securityService.getNamesById(securityIds);
    for (PortfolioPosition portfolioPosition : portfolioPositions) {
      portfolioPosition.setDisplayName(securityNames.get(portfolioPosition.getSecurityIds().getFirst()));
    }
  }

  /**
   * Consolidates the given {@link PortfolioPosition}s. Requirement: Each {@link PortfolioPosition#getSecurityIds()} contains
   * exactly one ID, i.e. the positions have not previously been consolidated.
   */
  private List<PortfolioPosition> consolidatePortfolioPositions(List<PortfolioPosition> portfolioPositions) {
    List<PortfolioPosition> consolidated = new ArrayList<>(portfolioPositions.size());
    Set<Long> securityIds = portfolioPositions.stream().map(p -> p.getSecurityIds().getFirst()).collect(Collectors.toSet());
    Map<Long, String> securityNames = securityService.getNamesById(securityIds);
    Map<Long, SecurityGroup> securityGroups = securityGroupService.getSecurityGroupsBySecurityId();
    Map<Long, PortfolioPosition> consolidatedPositions = new HashMap<>();
    securityIds.retainAll(securityGroups.keySet());
    SecurityGroup securityGroup;
    PortfolioPosition consolidatedPosition;

    for (PortfolioPosition portfolioPosition : portfolioPositions) {
      securityGroup = securityGroups.get(portfolioPosition.getSecurityIds().getFirst());
      if (securityGroup == null) {
        consolidated.add(portfolioPosition);
        portfolioPosition.setDisplayName(securityNames.get(portfolioPosition.getSecurityIds().getFirst()));
      } else {
        consolidatedPosition = consolidatedPositions.get(securityGroup.getId());
        if (consolidatedPosition == null) {
          consolidatedPosition = portfolioPosition;
          consolidated.add(consolidatedPosition);
          consolidatedPositions.put(securityGroup.getId(), consolidatedPosition);
          consolidatedPosition.setSecurityIds(new LinkedList<>(consolidatedPosition.getSecurityIds()));
          consolidatedPosition.setSecurityGroupId(securityGroup.getId());
          consolidatedPosition.setDisplayName(securityGroup.getName());
        } else {
          consolidate(consolidatedPosition, portfolioPosition);
        }
      }
    }

    for (PortfolioPosition portfolioPosition : consolidatedPositions.values()) {
      if (portfolioPosition.getSecurityIds().size() == 1) {
        portfolioPosition.setDisplayName(securityNames.get(portfolioPosition.getSecurityIds().getFirst()));
      }
    }

    return consolidated;
  }

  private void consolidate(PortfolioPosition target, PortfolioPosition source) {
    List<Long> targetSecurityIds = target.getSecurityIds();
    List<Long> otherSecurityIds = source.getSecurityIds();
    for (long securityId : otherSecurityIds) {
      if (!targetSecurityIds.contains(securityId)) {
        targetSecurityIds.add(securityId);
      }
    }

    BiFunction<BigDecimal, BigDecimal, BigDecimal> add = (targetValue, sourceValue) -> {
      BigDecimal targetNotNull = targetValue != null ? targetValue : ZERO;
      BigDecimal sourceNotNull = sourceValue != null ? sourceValue : ZERO;
      return targetNotNull.add(sourceNotNull, mathContext);
    };

    target.setCount(add.apply(target.getCount(), source.getCount()));
    target.setPurchaseValueAbsolute(add.apply(target.getPurchaseValueAbsolute(), source.getPurchaseValueAbsolute()));
    target.setPurchaseValueRelative(add.apply(target.getPurchaseValueRelative(), source.getPurchaseValueRelative()));
    target.setCurrentSizeAbsolute(add.apply(target.getCurrentSizeAbsolute(), source.getCurrentSizeAbsolute()));
    target.setCurrentSizeRelative(add.apply(target.getCurrentSizeRelative(), source.getCurrentSizeRelative()));
    target.setPerformanceAbsolute(target.getCurrentSizeAbsolute().subtract(target.getPurchaseValueAbsolute(), mathContext));
    setPerformanceRelative(target);
  }

  private PortfolioComposition toPortfolioComposition(List<PortfolioPosition> positions) {
    PortfolioComposition portfolioComposition = new PortfolioComposition();
    portfolioComposition.setPurchaseValueAbsolute(ZERO);
    portfolioComposition.setCurrentSizeAbsolute(ZERO);
    for (PortfolioPosition portfolioPosition : positions) {
      portfolioComposition.setPurchaseValueAbsolute(
          portfolioComposition.getPurchaseValueAbsolute().add(portfolioPosition.getPurchaseValueAbsolute(), mathContext));
      portfolioComposition.setCurrentSizeAbsolute(
          portfolioComposition.getCurrentSizeAbsolute().add(portfolioPosition.getCurrentSizeAbsolute(), mathContext));
    }
    portfolioComposition.setPerformanceAbsolute(
        portfolioComposition.getCurrentSizeAbsolute().subtract(portfolioComposition.getPurchaseValueAbsolute(), mathContext));
    portfolioComposition.setPerformanceRelative(
        ratioOf(portfolioComposition.getPerformanceAbsolute(), portfolioComposition.getPurchaseValueAbsolute(), mathContext));
    portfolioComposition.setPositions(positions);
    return portfolioComposition;
  }
  @AllArgsConstructor
  private static class ShareBatch {

    BigDecimal remainingShares;
    BigDecimal pricePerShare;
  }
}
