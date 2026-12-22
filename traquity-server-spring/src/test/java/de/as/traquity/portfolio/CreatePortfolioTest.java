package de.as.traquity.portfolio;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import de.as.traquity.portfolio.api.model.PortfolioCreateDto;
import de.as.traquity.portfolio.api.model.PortfolioReadDto;
import integration.IntegrationTest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;

@IntegrationTest
class CreatePortfolioTest {

  private static final String ENDPOINT = "/portfolios";

  private final ObjectMapper objectMapper = new ObjectMapper().findAndRegisterModules();

  @Autowired
  private MockMvc mockMvc;

  @Autowired
  private PortfolioRepository portfolioRepository;

  private PortfolioCreateDto requestBody;

  @BeforeEach
  void beforeEach() {
    requestBody = new PortfolioCreateDto();
    requestBody.setName("My new Portfolio");
    requestBody.setCurrency("EUR");
  }

  @Test
  void createPortfolio_ok() throws Exception {
    runPositiveTestCase();
  }

  @Test
  void createPortfolio_USD_ok() throws Exception {
    requestBody.setCurrency("USD");
    runPositiveTestCase();
  }

  @Test
  void createPortfolio_trimName_ok() throws Exception {
    requestBody.setName("  this will be trimmed\t");
    PortfolioReadDto responseBody = runPositiveTestCase();
    assertThat(responseBody.getName()).isEqualTo("this will be trimmed");
    PortfolioEntity entity = portfolioRepository.findById(responseBody.getId()).orElseThrow();
    assertThat(entity.getName()).isEqualTo("this will be trimmed");
  }

  @Test
  void createPortfolio_noName_badRequest() throws Exception {
    requestBody.setName(null);
    runNegativeTestCase(HttpStatus.BAD_REQUEST);
  }

  @Test
  void createPortfolio_emptyName_badRequest() throws Exception {
    requestBody.setName("");
    runNegativeTestCase(HttpStatus.BAD_REQUEST);
  }

  @Test
  void createPortfolio_blankName_badRequest() throws Exception {
    requestBody.setName("  \t ");
    runNegativeTestCase(HttpStatus.BAD_REQUEST);
  }

  @Test
  void createPortfolio_nameExistsAlready_conflict() throws Exception {
    requestBody.setName("My other portfolio");
    runNegativeTestCase(HttpStatus.CONFLICT);
  }

  @Test
  void createPortfolio_trimmedNameExistsAlready_conflict() throws Exception {
    requestBody.setName(" My other portfolio ");
    runNegativeTestCase(HttpStatus.CONFLICT);
  }

  @Test
  void createPortfolio_unsupportedCurrency_badRequest() throws Exception {
    requestBody.setCurrency("ABC");
    runNegativeTestCase(HttpStatus.BAD_REQUEST);
  }

  @Test
  void createPortfolio_noCurrency_badRequest() throws Exception {
    requestBody.setCurrency(null);
    runNegativeTestCase(HttpStatus.BAD_REQUEST);
  }

  @Test
  void createPortfolio_emptyCurrency_badRequest() throws Exception {
    requestBody.setCurrency("");
    runNegativeTestCase(HttpStatus.BAD_REQUEST);
  }

  @Test
  void createPortfolio_blankCurrency_badRequest() throws Exception {
    requestBody.setCurrency("   ");
    runNegativeTestCase(HttpStatus.BAD_REQUEST);
  }

  private PortfolioReadDto runPositiveTestCase() throws Exception {
    long numberOfPortfolios = portfolioRepository.count();
    MvcResult mvcResult = postPortfolio().andExpect(status().isCreated()).andReturn();

    // verify response
    PortfolioReadDto responseBody =
        objectMapper.readValue(mvcResult.getResponse().getContentAsString(), PortfolioReadDto.class);
    verifyResponseBody(responseBody);
    verifyLocationHeader(mvcResult);

    // verify database
    assertThat(portfolioRepository.count()).isEqualTo(numberOfPortfolios + 1);
    verifyDatabase(responseBody.getId());
    return responseBody;
  }

  private void runNegativeTestCase(HttpStatus expectedStatus) throws Exception {
    long numberOfPortfolios = portfolioRepository.count();
    MvcResult mvcResult = postPortfolio().andExpect(status().is(expectedStatus.value())).andReturn();
    assertThat(mvcResult.getResponse().getContentLength()).isZero();
    assertThat(mvcResult.getResponse().getHeader("Location")).isNull();
    assertThat(portfolioRepository.count()).isEqualTo(numberOfPortfolios);
  }

  private ResultActions postPortfolio() throws Exception {
    return mockMvc.perform(
        post(ENDPOINT).contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(requestBody)));
  }

  private void verifyDatabase(long expectedId) {
    PortfolioEntity entity = portfolioRepository.findById(expectedId).orElseThrow();
    assertThat(entity.getVersion()).isEqualTo(0);
    assertThat(entity.getName()).isEqualTo(requestBody.getName().trim());
    assertThat(entity.getCurrency()).isEqualTo(requestBody.getCurrency());
  }

  private void verifyResponseBody(PortfolioReadDto responseBody) {
    assertThat(responseBody.getId()).isGreaterThan(0);
    assertThat(responseBody.getVersion()).isEqualTo(0);
    assertThat(responseBody.getName()).isEqualTo(requestBody.getName().trim());
    assertThat(responseBody.getCurrency()).isEqualTo(requestBody.getCurrency());
    assertThat(responseBody.getLinks()).isNotNull();
    assertThat(responseBody.getLinks().getLogo()).isNull();
  }

  private void verifyLocationHeader(MvcResult mvcResult) throws Exception {
    String locationHeader = mvcResult.getResponse().getHeader("Location");
    PortfolioReadDto responseBody =
        objectMapper.readValue(mvcResult.getResponse().getContentAsString(), PortfolioReadDto.class);
    assertThat(locationHeader).isEqualTo(ENDPOINT + "/" + responseBody.getId());
  }
}
