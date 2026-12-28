package integration.sql;

import de.as.traquity.portfolio.transaction.Transaction;
import de.as.traquity.price.security.historical.HistoricalSecurityPrice;
import de.as.traquity.thirdpartyaccess.thirdpartyapp.Access;
import de.as.traquity.thirdpartyaccess.thirdpartyapp.Area;
import de.as.traquity.thirdpartyaccess.thirdpartyapp.ThirdPartyAppPermission;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Time;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import lombok.experimental.UtilityClass;

@UtilityClass
public class TestDataQuery {

  private static final String DB_CONNECTION = "jdbc:h2:mem:traquity";
  private static final String DB_USER = "test-user";
  private static final String DB_PASSWORD = "test-password";

  static {
    try {
      DriverManager.registerDriver(new org.h2.Driver());
    } catch (SQLException e) {
      throw new RuntimeException(e);
    }
  }

  public static long getPortfolioCount() {
    return getCount("SELECT COUNT(*) FROM PORTFOLIO");
  }

  public static long getTransactionCount() {
    return getCount("SELECT COUNT(*) FROM TRANSACTION");
  }

  public static long getTransactionCountByPortfolioId(long portfolioId) {
    return getCount("SELECT COUNT(*) FROM TRANSACTION WHERE PORTFOLIO_ID = ?", portfolioId);
  }

  public static long getTransactionCountByPortfolioIdOnOrBefore(long portfolioId, LocalDate date) {
    return getCount("SELECT COUNT(*) FROM TRANSACTION WHERE PORTFOLIO_ID = ? AND DATE <= ?", portfolioId, date);
  }

  public static long getTradeCountExceptFreeBuys(long securityId, LocalDate date) {
    return getCount("""
        SELECT COUNT(*) FROM TRANSACTION
        WHERE SECURITY_ID = ? AND DATE = ? AND TRANSACTION_TYPE IN ('BUY', 'SELL') AND QUANTITY_ORIGINAL > 0
        AND (TRANSACTION_TYPE = 'SELL' OR GROSS_VALUE <> 0)
        """, securityId, date);
  }

  public static long getDividendAnnouncementCountBySecurityId(long securityId) {
    return getCount("SELECT COUNT(*) FROM DIVIDEND_ANNOUNCEMENT WHERE SECURITY_ID = ?", securityId);
  }

  public static long getDividendAnnouncementCountByDataSourceId(long dataSourceId) {
    return getCount("SELECT COUNT(*) FROM DIVIDEND_ANNOUNCEMENT WHERE DATA_SOURCE_ID = ?", dataSourceId);
  }

  public static long getDividendAnnouncementConfigCountBySecurityId(long securityId) {
    return getCount("SELECT COUNT(*) FROM DIVIDEND_ANNOUNCEMENT_CONFIG WHERE SECURITY_ID = ?", securityId);
  }

  public static long getDividendAnnouncementConfigCountByDataSourceId(long dataSourceId) {
    return getCount("SELECT COUNT(*) FROM DIVIDEND_ANNOUNCEMENT_CONFIG WHERE DATA_SOURCE_ID = ?", dataSourceId);
  }

  public static long getDividendAnnouncementDataSourceHeadersByDataSourceId(long dataSourceId) {
    return getCount("SELECT COUNT(*) FROM DIVIDEND_ANNOUNCEMENT_DATA_SOURCE_REQUEST_HEADER WHERE DATA_SOURCE_ID = ?", dataSourceId);
  }

  public static long getDividendAnnouncementDataSourceCurrencyMappingsByDataSourceId(long dataSourceId) {
    return getCount("SELECT COUNT(*) FROM DIVIDEND_ANNOUNCEMENT_DATA_SOURCE_CURRENCY_MAPPING WHERE DATA_SOURCE_ID = ?", dataSourceId);
  }

  public static Transaction getTransaction(long transactionId) {
    return querySingleRow("SELECT * FROM TRANSACTION WHERE ID = ?", result -> {
      Transaction transaction = new Transaction();
      transaction.setId(transactionId);
      transaction.setVersion(result.getLong("VERSION"));
      transaction.setDate(result.getDate("DATE").toLocalDate());
      Time time = result.getTime("TIME");
      if (time != null) {
        transaction.setTime(time.toLocalTime());
      }
      transaction.setPortfolioId(result.getLong("PORTFOLIO_ID"));
      transaction.setSecurityId(result.getLong("SECURITY_ID"));
      transaction.setQuantityOriginal(result.getBigDecimal("QUANTITY_ORIGINAL"));
      transaction.setQuantitySplitAdjusted(result.getBigDecimal("QUANTITY_SPLIT_ADJUSTED"));
      transaction.setGrossValue(result.getBigDecimal("GROSS_VALUE"));
      transaction.setTax(result.getBigDecimal("TAX"));
      transaction.setFee(result.getBigDecimal("FEE"));
      return transaction;
    }, transactionId);
  }

  public static long getHistoricalSecurityPriceCountBySecurityId(long securityId) {
    return getCount("SELECT COUNT(*) FROM HISTORICAL_SECURITY_PRICE WHERE SECURITY_ID = ?", securityId);
  }

  public static HistoricalSecurityPrice getHistoricalSecurityPrice(long securityId, LocalDate date) {
    return querySingleRow("SELECT * FROM HISTORICAL_SECURITY_PRICE WHERE SECURITY_ID = ? AND DATE = ?", result -> {
      HistoricalSecurityPrice price = new HistoricalSecurityPrice();
      price.setSecurityId(securityId);
      price.setPrice(result.getBigDecimal("PRICE"));
      price.setCurrency(result.getString("CURRENCY"));
      price.setDate(date);
      price.setDataSourceId(result.getObject("DATA_SOURCE_ID", Long.class));
      return price;
    }, securityId, date);
  }

  public static long getHistoricalSecurityPriceCount() {
    return getCount("SELECT COUNT(*) FROM HISTORICAL_SECURITY_PRICE");
  }

  public static long getHistoricalSecurityPriceCountBySecurityIdAndDate(long securityId, LocalDate date) {
    return getCount("SELECT COUNT(*) FROM HISTORICAL_SECURITY_PRICE WHERE SECURITY_ID = ? AND DATE = ?", securityId, date);
  }

  public static long getThirdPartyAppCount() {
    return getCount("SELECT COUNT(*) FROM THIRD_PARTY_APP");
  }

  public static ThirdPartyAppRow getThirdPartyApp(long thirdPartyAppId) {
    List<ThirdPartyAppPermission> permissions = queryRows(
        "SELECT AREA, ACCESS FROM THIRD_PARTY_APP_PERMISSION WHERE THIRD_PARTY_APP_ID = ?",
        result -> new ThirdPartyAppPermission(Area.valueOf(result.getString("AREA")), Access.valueOf(result.getString("ACCESS"))),
        thirdPartyAppId);
    return querySingleRow("SELECT NAME, PUBLIC_KEY, VERSION FROM THIRD_PARTY_APP WHERE ID = ?",
        result -> new ThirdPartyAppRow(result.getString("NAME"), result.getBytes("PUBLIC_KEY"), result.getLong("VERSION"), permissions),
        thirdPartyAppId);
  }

  public static List<TableColumn> getColumns(String tableName) {
    return queryRows("""
        SELECT COLUMN_NAME, IS_NULLABLE, DATA_TYPE, CHARACTER_MAXIMUM_LENGTH
        FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = 'PUBLIC' AND TABLE_NAME = ?
        ORDER BY ORDINAL_POSITION
        """, result -> new TableColumn(
        result.getString("COLUMN_NAME"),
        "YES".equals(result.getString("IS_NULLABLE")),
        result.getString("DATA_TYPE"),
        result.getObject("CHARACTER_MAXIMUM_LENGTH", Long.class)), tableName);
  }

  private static long getCount(String sql, Object... parameters) {
    return querySingleRow(sql, result -> result.getLong(1), parameters);
  }

  /**
   * Runs {@code sql} as a prepared statement with {@code parameters} bound in order and maps every row of its result.
   */
  private static <T> List<T> queryRows(String sql, RowMapper<T> mapper, Object... parameters) {
    try (Connection connection = DriverManager.getConnection(DB_CONNECTION, DB_USER, DB_PASSWORD);
        PreparedStatement statement = connection.prepareStatement(sql)) {
      for (int i = 0; i < parameters.length; i++) {
        statement.setObject(i + 1, parameters[i]);
      }
      List<T> rows = new ArrayList<>();
      try (ResultSet result = statement.executeQuery()) {
        while (result.next()) {
          rows.add(mapper.map(result));
        }
      }
      return rows;
    } catch (SQLException e) {
      throw new RuntimeException(e);
    }
  }

  /**
   * Runs {@code sql} as a prepared statement with {@code parameters} bound in order and maps the first row of its result.
   */
  private static <T> T querySingleRow(String sql, RowMapper<T> mapper, Object... parameters) {
    try (Connection connection = DriverManager.getConnection(DB_CONNECTION, DB_USER, DB_PASSWORD);
        PreparedStatement statement = connection.prepareStatement(sql)) {
      for (int i = 0; i < parameters.length; i++) {
        statement.setObject(i + 1, parameters[i]);
      }
      try (ResultSet result = statement.executeQuery()) {
        if (!result.next()) {
          throw new IllegalStateException("Query returned no row: " + sql);
        }
        return mapper.map(result);
      }
    } catch (SQLException e) {
      throw new RuntimeException(e);
    }
  }

  @FunctionalInterface
  private interface RowMapper<T> {

    T map(ResultSet result) throws SQLException;
  }
}
