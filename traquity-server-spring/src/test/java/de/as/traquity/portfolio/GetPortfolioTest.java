package de.as.traquity.portfolio;

import com.fasterxml.jackson.databind.ObjectMapper;
import de.as.traquity.portfolio.api.model.PortfolioReadDto;
import integration.IntegrationTest;
import static org.assertj.core.api.Assertions.assertThat;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@IntegrationTest
class GetPortfolioTest {

  private static final String ENDPOINT = "/portfolios/%d";
  private static final String LOGO_ENDPOINT = ENDPOINT + "/logo";

  private final ObjectMapper objectMapper = new ObjectMapper().findAndRegisterModules();

  @Autowired
  private MockMvc mockMvc;

  @Test
  void getPortfolio_empty_ok() throws Exception {
    MvcResult mvcResult = getPortfolio(3L).andExpect(status().isOk()).andReturn();
    PortfolioReadDto portfolio = objectMapper.readValue(mvcResult.getResponse().getContentAsString(), PortfolioReadDto.class);
    assertThat(portfolio.getId()).isEqualTo(3);
    assertThat(portfolio.getVersion()).isEqualTo(0);
    assertThat(portfolio.getName()).isEqualTo("Empty portfolio");
    assertThat(portfolio.getCurrency()).isEqualTo("EUR");
    verifyLogoLink(portfolio, true);
  }

  @Test
  void getPortfolio_notFound() throws Exception {
    MvcResult mvcResult = getPortfolio(999L).andExpect(status().isNotFound()).andReturn();
    assertThat(mvcResult.getResponse().getContentLength()).isZero();
  }

  @Test
  void getPortfolio_firstPortfolio_ok() throws Exception {
    MvcResult mvcResult = getPortfolio(1L).andExpect(status().isOk()).andReturn();
    PortfolioReadDto portfolio = objectMapper.readValue(mvcResult.getResponse().getContentAsString(), PortfolioReadDto.class);
    assertThat(portfolio.getId()).isEqualTo(1);
    assertThat(portfolio.getVersion()).isEqualTo(0);
    assertThat(portfolio.getName()).isEqualTo("My first portfolio");
    assertThat(portfolio.getCurrency()).isEqualTo("EUR");
    verifyLogoLink(portfolio, true);

  }

  @Test
  void getPortfolio_otherPortfolio_ok() throws Exception {
    MvcResult mvcResult = getPortfolio(2L).andExpect(status().isOk()).andReturn();
    PortfolioReadDto portfolio = objectMapper.readValue(mvcResult.getResponse().getContentAsString(), PortfolioReadDto.class);
    assertThat(portfolio.getId()).isEqualTo(2);
    assertThat(portfolio.getVersion()).isEqualTo(1);
    assertThat(portfolio.getName()).isEqualTo("My other portfolio");
    assertThat(portfolio.getCurrency()).isEqualTo("EUR");
    verifyLogoLink(portfolio, false);

  }

  @Test
  void getPortfolio_etf_ok() throws Exception {
    MvcResult mvcResult = getPortfolio(4L).andExpect(status().isOk()).andReturn();
    PortfolioReadDto portfolio = objectMapper.readValue(mvcResult.getResponse().getContentAsString(), PortfolioReadDto.class);
    assertThat(portfolio.getId()).isEqualTo(4);
    assertThat(portfolio.getVersion()).isEqualTo(0);
    assertThat(portfolio.getName()).isEqualTo("ETF");
    assertThat(portfolio.getCurrency()).isEqualTo("EUR");
    verifyLogoLink(portfolio, true);
  }

  @Test
  void getPortfolio_groupedSecurities_ok() throws Exception {
    MvcResult mvcResult = getPortfolio(7L).andExpect(status().isOk()).andReturn();
    PortfolioReadDto portfolio = objectMapper.readValue(mvcResult.getResponse().getContentAsString(), PortfolioReadDto.class);
    assertThat(portfolio.getId()).isEqualTo(7);
    assertThat(portfolio.getVersion()).isEqualTo(1);
    assertThat(portfolio.getName()).isEqualTo("Grouped Securities");
    assertThat(portfolio.getCurrency()).isEqualTo("EUR");
  }

  @Test
  void getPortfolio_ungroupedSecurities_ok() throws Exception {
    MvcResult mvcResult = getPortfolio(8L).andExpect(status().isOk()).andReturn();
    PortfolioReadDto portfolio = objectMapper.readValue(mvcResult.getResponse().getContentAsString(), PortfolioReadDto.class);
    assertThat(portfolio.getId()).isEqualTo(8);
    assertThat(portfolio.getVersion()).isEqualTo(0);
    assertThat(portfolio.getName()).isEqualTo("Ungrouped Securities");
    assertThat(portfolio.getCurrency()).isEqualTo("EUR");
  }

  private ResultActions getPortfolio(Long id) throws Exception {
    return mockMvc.perform(get(String.format(ENDPOINT, id)));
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
