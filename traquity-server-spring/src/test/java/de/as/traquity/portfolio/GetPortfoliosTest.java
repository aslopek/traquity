package de.as.traquity.portfolio;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.context.jdbc.SqlMergeMode.MergeMode.MERGE;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import de.as.traquity.portfolio.api.model.PortfolioReadDto;
import integration.IntegrationTest;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.jdbc.Sql;
import org.springframework.test.context.jdbc.SqlMergeMode;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;

@IntegrationTest
class GetPortfoliosTest {

  private static final String ENDPOINT = "/portfolios";
  private static final String LOGO_ENDPOINT = ENDPOINT + "/%d/logo";

  private final ObjectMapper objectMapper = new ObjectMapper().findAndRegisterModules();

  @Autowired
  private MockMvc mockMvc;

  @Test
  @SqlMergeMode(MERGE)
  @Sql(statements = {"DELETE FROM PORTFOLIO"})
  void getPortfolios_emptyDatabase() throws Exception {
    MvcResult mvcResult = getPortfolios().andExpect(status().isOk()).andReturn();
    List<PortfolioReadDto> portfolios =
        objectMapper.readValue(mvcResult.getResponse().getContentAsString(), new TypeReference<>() {
        });

    assertThat(portfolios).isEmpty();
  }

  @Test
  void getPortfolios_ok() throws Exception {
    MvcResult mvcResult = getPortfolios().andExpect(status().isOk()).andReturn();
    List<PortfolioReadDto> portfolios =
        objectMapper.readValue(mvcResult.getResponse().getContentAsString(), new TypeReference<>() {
        });

    assertThat(portfolios).hasSize(14);
    PortfolioReadDto portfolio = portfolios.getFirst();
    assertThat(portfolio.getId()).isEqualTo(1);
    assertThat(portfolio.getName()).isEqualTo("My first portfolio");
    assertThat(portfolio.getCurrency()).isEqualTo("EUR");
    assertThat(portfolio.getVersion()).isEqualTo(0);
    verifyLogoLink(portfolio, true);

    portfolio = portfolios.get(1);
    assertThat(portfolio.getId()).isEqualTo(2);
    assertThat(portfolio.getName()).isEqualTo("My other portfolio");
    assertThat(portfolio.getCurrency()).isEqualTo("EUR");
    assertThat(portfolio.getVersion()).isEqualTo(1);
    verifyLogoLink(portfolio, false);

    portfolio = portfolios.get(2);
    assertThat(portfolio.getId()).isEqualTo(3);
    assertThat(portfolio.getName()).isEqualTo("Empty portfolio");
    assertThat(portfolio.getCurrency()).isEqualTo("EUR");
    assertThat(portfolio.getVersion()).isEqualTo(0);
    verifyLogoLink(portfolio, true);

    portfolio = portfolios.get(3);
    assertThat(portfolio.getId()).isEqualTo(4);
    assertThat(portfolio.getName()).isEqualTo("ETF");
    assertThat(portfolio.getCurrency()).isEqualTo("EUR");
    assertThat(portfolio.getVersion()).isEqualTo(0);
    verifyLogoLink(portfolio, true);

    portfolio = portfolios.get(4);
    assertThat(portfolio.getId()).isEqualTo(5);
    assertThat(portfolio.getName()).isEqualTo("USD Portfolio 1");
    assertThat(portfolio.getCurrency()).isEqualTo("USD");
    assertThat(portfolio.getVersion()).isEqualTo(0);
    verifyLogoLink(portfolio, true);

    portfolio = portfolios.get(5);
    assertThat(portfolio.getId()).isEqualTo(6);
    assertThat(portfolio.getName()).isEqualTo("USD Portfolio 2");
    assertThat(portfolio.getCurrency()).isEqualTo("USD");
    assertThat(portfolio.getVersion()).isEqualTo(0);
    verifyLogoLink(portfolio, true);

    portfolio = portfolios.get(6);
    assertThat(portfolio.getId()).isEqualTo(7);
    assertThat(portfolio.getName()).isEqualTo("Grouped Securities");
    assertThat(portfolio.getCurrency()).isEqualTo("EUR");
    assertThat(portfolio.getVersion()).isEqualTo(1);
    verifyLogoLink(portfolio, true);

    portfolio = portfolios.get(7);
    assertThat(portfolio.getId()).isEqualTo(8);
    assertThat(portfolio.getName()).isEqualTo("Ungrouped Securities");
    assertThat(portfolio.getCurrency()).isEqualTo("EUR");
    assertThat(portfolio.getVersion()).isEqualTo(0);
    verifyLogoLink(portfolio, true);

    portfolio = portfolios.get(8);
    assertThat(portfolio.getId()).isEqualTo(9);
    assertThat(portfolio.getName()).isEqualTo("Purchase Value Zero");
    assertThat(portfolio.getCurrency()).isEqualTo("EUR");
    assertThat(portfolio.getVersion()).isEqualTo(0);
    verifyLogoLink(portfolio, true);

    portfolio = portfolios.get(9);
    assertThat(portfolio.getId()).isEqualTo(10);
    assertThat(portfolio.getName()).isEqualTo("Weekend First Transaction");
    assertThat(portfolio.getCurrency()).isEqualTo("EUR");
    assertThat(portfolio.getVersion()).isEqualTo(0);
    verifyLogoLink(portfolio, false);

    portfolio = portfolios.get(10);
    assertThat(portfolio.getId()).isEqualTo(11);
    assertThat(portfolio.getName()).isEqualTo("Position Performance");
    assertThat(portfolio.getCurrency()).isEqualTo("EUR");
    assertThat(portfolio.getVersion()).isEqualTo(0);
    verifyLogoLink(portfolio, false);

    portfolio = portfolios.get(11);
    assertThat(portfolio.getId()).isEqualTo(12);
    assertThat(portfolio.getName()).isEqualTo("Position Performance - Latest Price Fallback");
    assertThat(portfolio.getCurrency()).isEqualTo("EUR");
    assertThat(portfolio.getVersion()).isEqualTo(0);
    verifyLogoLink(portfolio, false);

    portfolio = portfolios.get(12);
    assertThat(portfolio.getId()).isEqualTo(13);
    assertThat(portfolio.getName()).isEqualTo("Purchase Value Zero - Second Portfolio");
    assertThat(portfolio.getCurrency()).isEqualTo("EUR");
    assertThat(portfolio.getVersion()).isEqualTo(0);
    verifyLogoLink(portfolio, false);

    portfolio = portfolios.get(13);
    assertThat(portfolio.getId()).isEqualTo(14);
    assertThat(portfolio.getName()).isEqualTo("Value Zero");
    assertThat(portfolio.getCurrency()).isEqualTo("EUR");
    assertThat(portfolio.getVersion()).isEqualTo(0);
    verifyLogoLink(portfolio, false);
  }

  private ResultActions getPortfolios() throws Exception {
    return mockMvc.perform(get(ENDPOINT));
  }

  private void verifyLogoLink(PortfolioReadDto responseBody, boolean shouldHaveLogo) {
    assertThat(responseBody.getLinks()).isNotNull();
    if (shouldHaveLogo) {
      assertThat(responseBody.getLinks().getLogo()).isEqualTo(String.format(LOGO_ENDPOINT, responseBody.getId()));
    } else {
      assertThat(responseBody.getLinks().getLogo()).isNull();
    }
  }
}
