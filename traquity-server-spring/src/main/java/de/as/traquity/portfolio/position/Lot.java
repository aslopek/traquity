package de.as.traquity.portfolio.position;

import static de.as.traquity.common.arithmetic.MathFunctions.cagr;
import static de.as.traquity.common.arithmetic.MathFunctions.ratioOf;
import static de.as.traquity.portfolio.transaction.api.model.TransactionTypeDto.BUY;
import static de.as.traquity.portfolio.transaction.api.model.TransactionTypeDto.SELL;
import static java.math.BigDecimal.ONE;
import static java.math.BigDecimal.ZERO;

import de.as.traquity.portfolio.transaction.Transaction;
import java.math.BigDecimal;
import java.math.MathContext;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class Lot {

  static void add(List<Lot> lots, Transaction transaction, Clock clock) throws IllegalArgumentException {
    if (lots == null || transaction == null || transaction.getTransactionType() != BUY || clock == null) {
      throw new IllegalArgumentException();
    }

    if (transaction.getQuantityForArithmeticOperations().compareTo(ZERO) == 0) {
      // do not add empty lots
      return;
    }

    BigDecimal fee = transaction.getFee() == null ? ZERO : transaction.getFee();
    BigDecimal tax = transaction.getTax() == null ? ZERO : transaction.getTax();
    long holdingPeriodInDays = ChronoUnit.DAYS.between(transaction.getDate(), LocalDate.now(clock));

    lots.add(Lot.builder()
        .portfolioId(transaction.getPortfolioId())
        .securityId(transaction.getSecurityId())
        .date(transaction.getDate())
        .time(transaction.getTime())
        .holdingPeriodInDays(holdingPeriodInDays)
        .quantity(transaction.getQuantityForArithmeticOperations())
        .purchaseValueAbsolute(transaction.getGrossValue())
        .fee(fee)
        .tax(tax)
        .build());
  }

  static void subtract(List<Lot> lots, Transaction transaction, MathContext mathContext) throws IllegalArgumentException {
    if (lots == null || transaction == null || transaction.getTransactionType() != SELL || mathContext == null) {
      throw new IllegalArgumentException();
    }

    BigDecimal remainingQuantity = transaction.getQuantityForArithmeticOperations();
    Lot lot;
    int lotIndex = 0;
    boolean remainingQuantityGreaterThanZero = remainingQuantity.compareTo(ZERO) > 0;
    boolean nextIndexAvailable = lotIndex < lots.size();

    while (remainingQuantityGreaterThanZero && nextIndexAvailable) {
      lot = lots.get(lotIndex);

      if (remainingQuantity.compareTo(lot.getQuantity()) > 0) {
        // lot will be removed, as more quantity remains than the current lot has
        remainingQuantity = remainingQuantity.subtract(lot.getQuantity());
        lot.setQuantity(ZERO);
      } else {
        // lot remains with a lower quantity
        lot.subtract(remainingQuantity, mathContext);
        break;
      }

      lotIndex++;
      remainingQuantityGreaterThanZero = remainingQuantity.compareTo(ZERO) > 0;
      nextIndexAvailable = lotIndex < lots.size();
    }

    while (!lots.isEmpty() && lots.getFirst().getQuantity().compareTo(ZERO) == 0) {
      // remove empty lots until first non-empty lot is encountered
      lots.removeFirst();
    }
  }

  static void calculateReturns(Iterable<Lot> lots, BigDecimal price, MathContext mathContext, Clock clock)
      throws IllegalArgumentException {
    if (lots == null || mathContext == null || clock == null) {
      throw new IllegalArgumentException();
    }

    BigDecimal purchaseValueAbsolute;
    BigDecimal marketValueAbsolute;
    BigDecimal returnAbsolute;

    for (Lot lot : lots) {
      purchaseValueAbsolute = lot.getPurchaseValueAbsolute();
      if (price == null) {
        lot.setMarketValueAbsolute(purchaseValueAbsolute);
        lot.setReturnAbsolute(ZERO);
        lot.setReturnRelative(ZERO);
        lot.setCagr(null);
        continue;
      }

      marketValueAbsolute = lot.quantity.multiply(price, mathContext);
      returnAbsolute = marketValueAbsolute.subtract(purchaseValueAbsolute, mathContext);

      lot.marketValueAbsolute = marketValueAbsolute;
      lot.returnAbsolute = returnAbsolute;
      lot.returnRelative = ratioOf(returnAbsolute, purchaseValueAbsolute, mathContext);
      lot.cagr = calculateCagr(lot, mathContext, clock);
    }
  }

  /**
   * @return the lot's compound annual growth rate, or {@code null} if none can be computed (zero purchase value, lot held for less than a
   *     day)
   */
  private static BigDecimal calculateCagr(Lot lot, MathContext mathContext, Clock clock) {
    LocalDate today = LocalDate.now(clock);
    if (lot.purchaseValueAbsolute.signum() == 0 || !lot.date.isBefore(today)) {
      return null;
    }
    BigDecimal growthFactor = ONE.add(lot.returnRelative, mathContext);
    return cagr(growthFactor, lot.date, today, mathContext);
  }

  private long portfolioId;
  private long securityId;
  private String currency;
  private LocalDate date;
  private LocalTime time;
  private long holdingPeriodInDays;

  @Builder.Default
  private BigDecimal quantity = ZERO;

  @Builder.Default
  private BigDecimal purchaseValueAbsolute = ZERO;

  @Builder.Default
  private BigDecimal fee = ZERO;

  @Builder.Default
  private BigDecimal tax = ZERO;

  @Builder.Default
  private BigDecimal marketValueAbsolute = ZERO;

  @Builder.Default
  private BigDecimal returnAbsolute = ZERO;

  @Builder.Default
  private BigDecimal returnRelative = ZERO;

  @Builder.Default
  private BigDecimal cagr = ZERO;

  private void subtract(BigDecimal quantityToBeSubtracted, MathContext mathContext) {
    BigDecimal newQuantity = quantity.subtract(quantityToBeSubtracted, mathContext);
    BigDecimal factor = newQuantity.divide(quantity, mathContext);
    quantity = newQuantity;
    purchaseValueAbsolute = purchaseValueAbsolute.multiply(factor, mathContext);
    fee = fee.multiply(factor, mathContext);
    tax = tax.multiply(factor, mathContext);
  }
}
