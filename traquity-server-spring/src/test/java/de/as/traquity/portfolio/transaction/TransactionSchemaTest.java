package de.as.traquity.portfolio.transaction;

import static org.assertj.core.api.Assertions.assertThat;

import integration.IntegrationTest;
import integration.sql.TableColumn;
import integration.sql.TestDataQuery;
import org.junit.jupiter.api.Test;

@IntegrationTest
class TransactionSchemaTest {

  @Test
  void columns_everyChangesetApplied_namesTypesAndNullability() {
    assertThat(TestDataQuery.getColumns("TRANSACTION")).containsExactly(
        new TableColumn("ID", false, "BIGINT", null),
        new TableColumn("CREATED_AT", false, "TIMESTAMP", null),
        new TableColumn("UPDATED_AT", false, "TIMESTAMP", null),
        new TableColumn("VERSION", false, "BIGINT", null),
        new TableColumn("DATE", false, "DATE", null),
        new TableColumn("TIME", true, "TIME", null),
        new TableColumn("PORTFOLIO_ID", false, "BIGINT", null),
        new TableColumn("SECURITY_ID", false, "BIGINT", null),
        new TableColumn("TRANSACTION_TYPE", false, "CHARACTER VARYING", 255L),
        new TableColumn("QUANTITY_ORIGINAL", false, "CHARACTER VARYING", 255L),
        new TableColumn("QUANTITY_SPLIT_ADJUSTED", true, "CHARACTER VARYING", 255L),
        new TableColumn("GROSS_VALUE", false, "CHARACTER VARYING", 255L),
        new TableColumn("TAX", true, "CHARACTER VARYING", 255L),
        new TableColumn("FEE", true, "CHARACTER VARYING", 255L));
  }
}
