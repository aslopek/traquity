package de.as.traquity.portfolio.transaction;

import static integration.PortfolioIds.FIRST_PORTFOLIO;
import static integration.SecurityIds.CRM;
import static java.time.Month.JANUARY;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.context.jdbc.SqlMergeMode.MergeMode.MERGE;

import integration.IntegrationTest;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.stream.Stream;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.jdbc.Sql;
import org.springframework.test.context.jdbc.SqlMergeMode;
import org.springframework.transaction.support.TransactionTemplate;

@IntegrationTest
@SqlMergeMode(MERGE)
class TransactionRepositoryTest {

  private static final long SELL_ID = 1001;

  private static final long BUY_ID = 1002;

  // the buy has the higher ID and the later time, so only ordering by date puts it first
  private static final String TRADES = """
      DELETE FROM TRANSACTION;
      INSERT INTO TRANSACTION(ID, DATE, TIME, PORTFOLIO_ID, SECURITY_ID, TRANSACTION_TYPE, SECURITY_COUNT_ORIGINAL, SECURITY_COUNT_SPLIT_ADJUSTED, GROSS_VALUE, TAX, FEE, CREATED_AT, UPDATED_AT, VERSION)
      VALUES (1001, '2024-01-10', '10:00:00', 1, (SELECT ID FROM SECURITY WHERE NAME = 'Salesforce'), 'SELL', '1', null, '110', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
             (1002, '2024-01-09', '11:00:00', 1, (SELECT ID FROM SECURITY WHERE NAME = 'Salesforce'), 'BUY', '2', null, '200', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0);
      """;

  @Autowired
  private TransactionRepository transactionRepository;

  @Autowired
  private TransactionTemplate transactionTemplate;

  private Trade buy;

  private Trade sell;

  private LocalDate buyDate;

  private LocalDate sellDate;

  @BeforeEach
  void beforeEach() {
    buyDate = LocalDate.of(2024, JANUARY, 9);
    sellDate = LocalDate.of(2024, JANUARY, 10);
    buy = new Trade(CRM, buyDate, FIRST_PORTFOLIO, new BigDecimal("2"), new BigDecimal("200"));
    sell = new Trade(CRM, sellDate, FIRST_PORTFOLIO, new BigDecimal("1"), new BigDecimal("110"));
  }

  @Test
  @Sql(statements = TRADES)
  void findAllTradesExceptFreeBuys_buyAndSell_oldestFirst() {
    assertThat(streamTrades()).containsExactly(buy, sell);
  }

  @Test
  @Sql(statements = {TRADES, "UPDATE TRANSACTION SET GROSS_VALUE = '0' WHERE ID = " + BUY_ID})
  void findAllTradesExceptFreeBuys_freeBuy_isLeftOut() {
    assertThat(streamTrades()).containsExactly(sell);
  }

  @Test
  @Sql(statements = {TRADES, "UPDATE TRANSACTION SET GROSS_VALUE = '0.00' WHERE ID = " + BUY_ID})
  void findAllTradesExceptFreeBuys_freeBuyWithDecimalZeros_isLeftOut() {
    assertThat(streamTrades()).containsExactly(sell);
  }

  @Test
  @Sql(statements = {TRADES, "UPDATE TRANSACTION SET GROSS_VALUE = '0.001' WHERE ID = " + BUY_ID})
  void findAllTradesExceptFreeBuys_buyBelowOneCent_isIncluded() {
    Trade buyBelowOneCent = new Trade(CRM, buyDate, FIRST_PORTFOLIO, new BigDecimal("2"), new BigDecimal("0.001"));

    assertThat(streamTrades()).containsExactly(buyBelowOneCent, sell);
  }

  @Test
  @Sql(statements = {TRADES, "UPDATE TRANSACTION SET GROSS_VALUE = '0' WHERE ID = " + SELL_ID})
  void findAllTradesExceptFreeBuys_sellAtZero_isIncluded() {
    Trade sellAtZero = new Trade(CRM, sellDate, FIRST_PORTFOLIO, new BigDecimal("1"), new BigDecimal("0"));

    assertThat(streamTrades()).containsExactly(buy, sellAtZero);
  }

  @Test
  @Sql(statements = {TRADES, "UPDATE TRANSACTION SET SECURITY_COUNT_ORIGINAL = '0.0' WHERE ID = " + SELL_ID})
  void findAllTradesExceptFreeBuys_tradeOfZeroShares_isLeftOut() {
    assertThat(streamTrades()).containsExactly(buy);
  }

  @Test
  @Sql(statements = {TRADES, "UPDATE TRANSACTION SET SECURITY_COUNT_ORIGINAL = '0.0001' WHERE ID = " + SELL_ID})
  void findAllTradesExceptFreeBuys_tradeOfFractionalShare_isIncluded() {
    Trade fractionalSell = new Trade(CRM, sellDate, FIRST_PORTFOLIO, new BigDecimal("0.0001"), new BigDecimal("110"));

    assertThat(streamTrades()).containsExactly(buy, fractionalSell);
  }

  @Test
  @Sql(statements = {TRADES, "UPDATE TRANSACTION SET TRANSACTION_TYPE = 'DIVIDEND' WHERE ID = " + SELL_ID})
  void findAllTradesExceptFreeBuys_dividend_isLeftOut() {
    assertThat(streamTrades()).containsExactly(buy);
  }

  @Test
  @Sql(statements = {TRADES, "UPDATE TRANSACTION SET DATE = '2024-01-10', TIME = '09:00:00' WHERE ID = " + BUY_ID})
  void findAllTradesExceptFreeBuys_laterTradeOnSameDate_comesLast() {
    Trade buyOnSellDate = new Trade(CRM, sellDate, FIRST_PORTFOLIO, new BigDecimal("2"), new BigDecimal("200"));

    assertThat(streamTrades()).containsExactly(buyOnSellDate, sell);
  }

  @Test
  @Sql(statements = {TRADES, "UPDATE TRANSACTION SET DATE = '2024-01-10', TIME = NULL WHERE ID = " + BUY_ID})
  void findAllTradesExceptFreeBuys_tradeWithoutTimeOnSameDate_comesFirst() {
    Trade buyWithoutTime = new Trade(CRM, sellDate, FIRST_PORTFOLIO, new BigDecimal("2"), new BigDecimal("200"));

    assertThat(streamTrades()).containsExactly(buyWithoutTime, sell);
  }

  @Test
  @Sql(statements = {TRADES, "UPDATE TRANSACTION SET ID = " + (SELL_ID - 1) + ", DATE = '2024-01-10', TIME = '10:00:00' WHERE ID = " + BUY_ID})
  void findAllTradesExceptFreeBuys_tradeAtSameDateAndTime_comesInOrderOfId() {
    Trade buyAtSameTime = new Trade(CRM, sellDate, FIRST_PORTFOLIO, new BigDecimal("2"), new BigDecimal("200"));

    assertThat(streamTrades()).containsExactly(buyAtSameTime, sell);
  }

  @Test
  @Sql(statements = TRADES)
  void findTradesBySecurityIdAndDateExceptFreeBuys_tradeOnOtherDate_isLeftOut() {
    assertThat(transactionRepository.findTradesBySecurityIdAndDateExceptFreeBuys(CRM, buyDate)).containsExactly(buy);
  }

  @Test
  @Sql(statements = {TRADES, """
      UPDATE TRANSACTION SET DATE = '2024-01-09', TRANSACTION_TYPE = 'BUY', SECURITY_ID = (SELECT ID FROM SECURITY WHERE NAME = 'Amazon') \
      WHERE ID =\s""" + SELL_ID})
  void findTradesBySecurityIdAndDateExceptFreeBuys_tradeOfOtherSecurity_isLeftOut() {
    assertThat(transactionRepository.findTradesBySecurityIdAndDateExceptFreeBuys(CRM, buyDate)).containsExactly(buy);
  }

  @Test
  @Sql(statements = {TRADES, """
      UPDATE TRANSACTION SET DATE = '2024-01-09', TRANSACTION_TYPE = 'BUY', GROSS_VALUE = '0.00' WHERE ID =\s""" + SELL_ID})
  void findTradesBySecurityIdAndDateExceptFreeBuys_freeBuy_isLeftOut() {
    assertThat(transactionRepository.findTradesBySecurityIdAndDateExceptFreeBuys(CRM, buyDate)).containsExactly(buy);
  }

  @Test
  @Sql(statements = {TRADES, "UPDATE TRANSACTION SET DATE = '2024-01-09', TIME = '12:00:00' WHERE ID = " + SELL_ID})
  void findTradesBySecurityIdAndDateExceptFreeBuys_laterTrade_comesLast() {
    Trade laterSell = new Trade(CRM, buyDate, FIRST_PORTFOLIO, new BigDecimal("1"), new BigDecimal("110"));

    assertThat(transactionRepository.findTradesBySecurityIdAndDateExceptFreeBuys(CRM, buyDate)).containsExactly(buy, laterSell);
  }

  @Test
  @Sql(statements = {TRADES, "UPDATE TRANSACTION SET DATE = '2024-01-10', TIME = NULL WHERE ID = " + BUY_ID})
  void findTradesBySecurityIdAndDateExceptFreeBuys_tradeWithoutTime_comesFirst() {
    Trade buyWithoutTime = new Trade(CRM, sellDate, FIRST_PORTFOLIO, new BigDecimal("2"), new BigDecimal("200"));

    assertThat(transactionRepository.findTradesBySecurityIdAndDateExceptFreeBuys(CRM, sellDate)).containsExactly(buyWithoutTime, sell);
  }

  @Test
  @Sql(statements = {TRADES, "UPDATE TRANSACTION SET ID = " + (SELL_ID - 1) + ", DATE = '2024-01-10', TIME = '10:00:00' WHERE ID = " + BUY_ID})
  void findTradesBySecurityIdAndDateExceptFreeBuys_tradeAtSameTime_comesInOrderOfId() {
    Trade buyAtSameTime = new Trade(CRM, sellDate, FIRST_PORTFOLIO, new BigDecimal("2"), new BigDecimal("200"));

    assertThat(transactionRepository.findTradesBySecurityIdAndDateExceptFreeBuys(CRM, sellDate)).containsExactly(buyAtSameTime, sell);
  }

  private List<Trade> streamTrades() {
    return transactionTemplate.execute(status -> {
      try (Stream<Trade> trades = transactionRepository.findAllTradesExceptFreeBuys()) {
        return trades.toList();
      }
    });
  }
}
