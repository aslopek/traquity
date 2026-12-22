package de.as.traquity.portfolio.dividend;

import static integration.SecurityIds.AAPL;
import static integration.SecurityIds.GOOG;
import static integration.SecurityIds.GOOGL;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.context.jdbc.SqlMergeMode.MergeMode.MERGE;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import de.as.traquity.portfolio.dividend.api.model.DividendYieldDto;
import de.as.traquity.portfolio.dividend.api.model.DividendsDto;
import integration.IntegrationTest;
import java.util.Objects;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.jdbc.Sql;
import org.springframework.test.context.jdbc.SqlMergeMode;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@IntegrationTest
class DividendYieldPositionIdCollisionTest {

  private static final String ENDPOINT = "/portfolio-dividends";
  private static final long COLLISION_PORTFOLIO = 100;
  private static final long ALPHABET_GROUP = 2;

  private final ObjectMapper objectMapper = new ObjectMapper().findAndRegisterModules();

  @Autowired
  private MockMvc mockMvc;

  /**
   * GIVEN: A portfolio with a position of a single security that is in no security group<br>
   * AND: Apple's ID equals the ID of the security group Alphabet<br>
   * AND: A position of the securities Alphabet A and Alphabet C, consolidated as the security group Alphabet<br>
   * AND: Each of the three securities paid a dividend within the trailing twelve months<br>
   * WHEN: Calling GET dividends endpoint<br>
   * THEN: The dividend yields list the single security and the security group separately<br>
   * AND: Each shows only the income of its own securities
   */
  @Test
  @SqlMergeMode(MERGE)
  @Sql(statements = """
      INSERT INTO PORTFOLIO(ID, NAME, CURRENCY, CREATED_AT, UPDATED_AT, VERSION)
      VALUES (100, 'Position ID Collision', 'EUR', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0);
      INSERT INTO TRANSACTION(ID, DATE, TIME, PORTFOLIO_ID, SECURITY_ID, TRANSACTION_TYPE, SECURITY_COUNT_ORIGINAL, SECURITY_COUNT_SPLIT_ADJUSTED, GROSS_VALUE, TAX, FEE, CREATED_AT, UPDATED_AT, VERSION)
      VALUES (1001, '2023-01-02', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Apple'), 'BUY', '10', null, '1000', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
             (1002, '2023-01-02', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Alphabet A'), 'BUY', '10', null, '2000', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
             (1003, '2023-01-02', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Alphabet C'), 'BUY', '10', null, '3000', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
             (1004, DATEADD('DAY', -30, CURRENT_DATE), null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Apple'), 'DIVIDEND', '10', null, '10', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
             (1005, DATEADD('DAY', -30, CURRENT_DATE), null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Alphabet A'), 'DIVIDEND', '10', null, '20', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
             (1006, DATEADD('DAY', -30, CURRENT_DATE), null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Alphabet C'), 'DIVIDEND', '10', null, '30', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0);
      """)
  void getDividends_singleSecurityIdEqualsSecurityGroupId_yieldsStaySeparate() throws Exception {
    assertThat(AAPL).isEqualTo(ALPHABET_GROUP);

    DividendsDto dividends = getDividends(COLLISION_PORTFOLIO);

    assertThat(dividends.getDividendYield()).hasSize(2);
    DividendYieldDto apple = yieldOf(dividends, null);
    assertThat(apple.getSecurityIds()).containsExactly(AAPL);
    assertThat(apple.getDisplayName()).isEqualTo("Apple");
    assertThat(apple.getTtmIncomeGross()).isEqualByComparingTo("10");
    DividendYieldDto alphabet = yieldOf(dividends, ALPHABET_GROUP);
    assertThat(alphabet.getSecurityIds()).containsExactlyInAnyOrder(GOOGL, GOOG);
    assertThat(alphabet.getDisplayName()).isEqualTo("Alphabet");
    assertThat(alphabet.getTtmIncomeGross()).isEqualByComparingTo("50");
  }

  private DividendsDto getDividends(long portfolioId) throws Exception {
    String url = String.format("%s?portfolioIds=%d&includeSpecialDividends=true", ENDPOINT, portfolioId);
    MvcResult mvcResult = mockMvc.perform(get(url)).andExpect(status().isOk()).andReturn();
    return objectMapper.readValue(mvcResult.getResponse().getContentAsString(), DividendsDto.class);
  }

  private DividendYieldDto yieldOf(DividendsDto dividends, Long securityGroupId) {
    return dividends.getDividendYield().stream()
        .filter(e -> Objects.equals(e.getSecurityGroupId(), securityGroupId))
        .findFirst().orElseThrow();
  }
}
