package de.as.traquity.portfolio;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import de.as.traquity.portfolio.api.model.PortfolioReadDto;
import de.as.traquity.portfolio.api.model.PortfolioUpdateDto;
import integration.IntegrationTest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;

@IntegrationTest
class UpdatePortfolioTest {

  private static final String ENDPOINT = "/portfolios/%d";
  private static final String LOGO_ENDPOINT = ENDPOINT + "/logo";

  private final ObjectMapper objectMapper = new ObjectMapper().findAndRegisterModules();

  @Autowired
  private MockMvc mockMvc;

  @Autowired
  private PortfolioRepository portfolioRepository;


  private PortfolioUpdateDto requestBody;

  @BeforeEach
  void beforeEach() {
    requestBody = new PortfolioUpdateDto();
    requestBody.setName("Updated Portfolio Name");
    requestBody.setCurrency("EUR");
    requestBody.setVersion(0L);
  }

  @Test
  void updatePortfolio_name_ok() throws Exception {
    MvcResult mvcResult = putPortfolio(1L).andExpect(status().isOk()).andReturn();

    PortfolioReadDto responseBody =
        objectMapper.readValue(mvcResult.getResponse().getContentAsString(), PortfolioReadDto.class);
    assertThat(responseBody.getId()).isEqualTo(1L);
    assertThat(responseBody.getName()).isEqualTo(requestBody.getName());
    assertThat(responseBody.getCurrency()).isEqualTo(requestBody.getCurrency());
    assertThat(responseBody.getVersion()).isEqualTo(requestBody.getVersion() + 1);
    verifyLogoLink(responseBody, true);

    PortfolioEntity portfolioEntity = portfolioRepository.findById(1L).orElseThrow();
    assertThat(portfolioEntity.getName()).isEqualTo(requestBody.getName());
    assertThat(portfolioEntity.getCurrency()).isEqualTo(requestBody.getCurrency());
    assertThat(portfolioEntity.getVersion()).isEqualTo(requestBody.getVersion() + 1);
  }

  @Test
  void updatePortfolio_trimmedName_ok() throws Exception {
    requestBody.setName("  \tUpdated Portfolio Name ");
    MvcResult mvcResult = putPortfolio(1L).andExpect(status().isOk()).andReturn();

    PortfolioReadDto responseBody =
        objectMapper.readValue(mvcResult.getResponse().getContentAsString(), PortfolioReadDto.class);
    assertThat(responseBody.getId()).isEqualTo(1L);
    assertThat(responseBody.getName()).isEqualTo("Updated Portfolio Name");
    assertThat(responseBody.getCurrency()).isEqualTo(requestBody.getCurrency());
    assertThat(responseBody.getVersion()).isEqualTo(requestBody.getVersion() + 1);
    verifyLogoLink(responseBody, true);

    PortfolioEntity portfolioEntity = portfolioRepository.findById(1L).orElseThrow();
    assertThat(portfolioEntity.getName()).isEqualTo("Updated Portfolio Name");
    assertThat(portfolioEntity.getCurrency()).isEqualTo(requestBody.getCurrency());
    assertThat(portfolioEntity.getVersion()).isEqualTo(requestBody.getVersion() + 1);
  }

  @Test
  void updatePortfolio_currency_badRequest() throws Exception {
    requestBody.setCurrency("USD");
    MvcResult mvcResult = putPortfolio(1L).andExpect(status().isBadRequest()).andReturn();
    assertThat(mvcResult.getResponse().getContentLength()).isZero();

    PortfolioEntity portfolioEntity = portfolioRepository.findById(1L).orElseThrow();
    assertThat(portfolioEntity.getCurrency()).isEqualTo("EUR");
    assertThat(portfolioEntity.getVersion()).isEqualTo(0);
  }

  @Test
  void updatePortfolio_notFound() throws Exception {
    long portfolioCount = portfolioRepository.count();
    MvcResult mvcResult = putPortfolio(999L).andExpect(status().isNotFound()).andReturn();
    assertThat(mvcResult.getResponse().getContentLength()).isZero();
    assertThat(portfolioRepository.count()).isEqualTo(portfolioCount);
  }

  @Test
  void updatePortfolio_duplicateName_conflict() throws Exception {
    requestBody.setName("My other portfolio");
    MvcResult mvcResult = putPortfolio(1L).andExpect(status().isConflict()).andReturn();
    assertThat(mvcResult.getResponse().getContentLength()).isZero();

    PortfolioEntity portfolioEntity = portfolioRepository.findById(1L).orElseThrow();
    assertThat(portfolioEntity.getName()).isEqualTo("My first portfolio");
    assertThat(portfolioEntity.getVersion()).isEqualTo(0);
  }

  @Test
  void updatePortfolio_wrongVersion_conflict() throws Exception {
    MvcResult mvcResult = putPortfolio(2L).andExpect(status().isConflict()).andReturn();
    assertThat(mvcResult.getResponse().getContentLength()).isZero();

    PortfolioEntity portfolioEntity = portfolioRepository.findById(2L).orElseThrow();
    assertThat(portfolioEntity.getName()).isEqualTo("My other portfolio");
    assertThat(portfolioEntity.getVersion()).isEqualTo(1);
  }

  private ResultActions putPortfolio(long id) throws Exception {
    return mockMvc.perform(put(String.format(ENDPOINT, id)).contentType(MediaType.APPLICATION_JSON)
        .content(objectMapper.writeValueAsString(requestBody)));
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
