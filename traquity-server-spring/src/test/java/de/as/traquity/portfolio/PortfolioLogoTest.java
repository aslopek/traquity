package de.as.traquity.portfolio;

import integration.PortfolioIds;
import integration.IntegrationTest;
import java.io.IOException;
import java.io.InputStream;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Fail.fail;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@IntegrationTest
class PortfolioLogoTest {

  private static final String ENDPOINT = "/portfolios/%d/logo";
  private static byte[] greenLogo;
  private static byte[] blueLargeLogo;
  private static byte[] blueLargeLogoScaled;
  private static byte[] portfolio1Logo;

  @Autowired
  private MockMvc mockMvc;

  @Autowired
  private PortfolioLogoRepository portfolioLogoRepository;

  @BeforeAll
  static void beforeAll() {
    try (InputStream inputStream = PortfolioLogoTest.class.getClassLoader()
        .getResourceAsStream("db/example-data/green.png")) {
      if (inputStream == null) {
        throw new IOException();
      }
      greenLogo = inputStream.readAllBytes();
    } catch (IOException e) {
      fail(e.getMessage());
    }

    try (InputStream inputStream = PortfolioLogoTest.class.getClassLoader()
        .getResourceAsStream("logos/blue-large.png")) {
      if (inputStream == null) {
        throw new IOException();
      }
      blueLargeLogo = inputStream.readAllBytes();
    } catch (IOException e) {
      fail(e.getMessage());
    }

    try (InputStream inputStream = PortfolioLogoTest.class.getClassLoader()
        .getResourceAsStream("logos/blue-large-scaled.png")) {
      if (inputStream == null) {
        throw new IOException();
      }
      blueLargeLogoScaled = inputStream.readAllBytes();
    } catch (IOException e) {
      fail(e.getMessage());
    }

    try (InputStream inputStream = PortfolioLogoTest.class.getClassLoader()
        .getResourceAsStream("db/example-data/blue.png")) {
      if (inputStream == null) {
        throw new IOException();
      }
      portfolio1Logo = inputStream.readAllBytes();
    } catch (IOException e) {
      fail(e.getMessage());
    }
  }

  @Test
  void getLogo_ok() throws Exception {
    MvcResult mvcResult = mockMvc.perform(get(String.format(ENDPOINT, PortfolioIds.FIRST_PORTFOLIO)))
        .andExpect(status().isOk()).andReturn();
    assertThat(mvcResult.getResponse().getContentType()).isEqualTo("image/png");

    byte[] fromDb = portfolioLogoRepository.findById(1L).orElseThrow().getLogo();
    byte[] fromResponse = mvcResult.getResponse().getContentAsByteArray();
    assertThat(fromResponse).isEqualTo(fromDb);
    assertThat(fromResponse).isEqualTo(portfolio1Logo);
  }

  @Test
  void getLogo_notFound() throws Exception {
    MvcResult mvcResult = mockMvc.perform(get(String.format(ENDPOINT, 2))).andExpect(status().isNotFound()).andReturn();
    assertThat(mvcResult.getResponse().getContentLength()).isZero();
  }

  @Test
  void putLogo_replaceExisting_noScaling() throws Exception {
    final long portfolioId = 1;
    // precondition
    assertThat(portfolioLogoRepository.existsById(portfolioId)).isTrue();

    MvcResult mvcResult = putLogo(portfolioId, portfolio1Logo).andExpect(status().isNoContent()).andReturn();
    assertThat(mvcResult.getResponse().getContentLength()).isZero();

    byte[] fromDb = portfolioLogoRepository.findById(portfolioId).orElseThrow().getLogo();
    assertThat(fromDb).isEqualTo(portfolio1Logo);
  }

  @Test
  void putLogo_replaceExisting_scaleDown() throws Exception {
    final long portfolioId = PortfolioIds.FIRST_PORTFOLIO;
    // precondition
    assertThat(portfolioLogoRepository.existsById(portfolioId)).isTrue();

    MvcResult mvcResult = putLogo(portfolioId, blueLargeLogo).andExpect(status().isNoContent()).andReturn();
    assertThat(mvcResult.getResponse().getContentLength()).isZero();

    byte[] fromDb = portfolioLogoRepository.findById(portfolioId).orElseThrow().getLogo();
    assertThat(fromDb).isEqualTo(blueLargeLogoScaled);
  }

  @Test
  void putLogo_addNew_noScaling() throws Exception {
    final long portfolioId = PortfolioIds.OTHER_PORTFOLIO;
    // precondition
    assertThat(portfolioLogoRepository.existsById(portfolioId)).isFalse();

    MvcResult mvcResult = putLogo(portfolioId, greenLogo).andExpect(status().isNoContent()).andReturn();
    assertThat(mvcResult.getResponse().getContentLength()).isZero();

    byte[] fromDb = portfolioLogoRepository.findById(portfolioId).orElseThrow().getLogo();
    assertThat(fromDb).isEqualTo(greenLogo);
  }

  @Test
  void putLogo_addNew_scaleDown() throws Exception {
    final long portfolioId = PortfolioIds.OTHER_PORTFOLIO;
    // precondition
    assertThat(portfolioLogoRepository.existsById(portfolioId)).isFalse();

    MvcResult mvcResult = putLogo(portfolioId, blueLargeLogo).andExpect(status().isNoContent()).andReturn();
    assertThat(mvcResult.getResponse().getContentLength()).isZero();

    byte[] fromDb = portfolioLogoRepository.findById(portfolioId).orElseThrow().getLogo();
    assertThat(fromDb).isEqualTo(blueLargeLogoScaled);
  }

  @Test
  void putLogo_portfolioDoesNotExist_notFound() throws Exception {
    final long portfolioId = 999;
    final long count = portfolioLogoRepository.count();

    MvcResult mvcResult = putLogo(portfolioId, portfolio1Logo).andExpect(status().isNotFound()).andReturn();
    assertThat(mvcResult.getResponse().getContentLength()).isZero();

    assertThat(portfolioLogoRepository.count()).isEqualTo(count);
    assertThat(portfolioLogoRepository.existsById(portfolioId)).isFalse();
  }

  @Test
  void putLogo_magicBytesAreWrong_badRequest() throws Exception {
    final long portfolioId = PortfolioIds.OTHER_PORTFOLIO;
    final long count = portfolioLogoRepository.count();

    byte[] requestBody = {0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08, 0x09};
    MvcResult mvcResult = putLogo(portfolioId, requestBody).andExpect(status().isBadRequest()).andReturn();
    assertThat(mvcResult.getResponse().getContentLength()).isZero();

    assertThat(portfolioLogoRepository.count()).isEqualTo(count);
    assertThat(portfolioLogoRepository.existsById(portfolioId)).isFalse();
  }

  @Test
  void deleteLogo_exists_ok() throws Exception {
    final long portfolioId = PortfolioIds.FIRST_PORTFOLIO;
    //  precondition
    assertThat(portfolioLogoRepository.existsById(portfolioId)).isTrue();

    final long count = portfolioLogoRepository.count();

    MvcResult mvcResult =
        mockMvc.perform(delete(String.format(ENDPOINT, portfolioId))).andExpect(status().isNoContent()).andReturn();
    assertThat(mvcResult.getResponse().getContentLength()).isZero();

    assertThat(portfolioLogoRepository.count()).isEqualTo(count - 1);
    assertThat(portfolioLogoRepository.existsById(portfolioId)).isFalse();
  }

  @Test
  void deleteLogo_doesNotExist_ok() throws Exception {
    final long portfolioId = PortfolioIds.OTHER_PORTFOLIO;
    //  precondition
    assertThat(portfolioLogoRepository.existsById(portfolioId)).isFalse();

    final long count = portfolioLogoRepository.count();

    MvcResult mvcResult =
        mockMvc.perform(delete(String.format(ENDPOINT, portfolioId))).andExpect(status().isNoContent()).andReturn();
    assertThat(mvcResult.getResponse().getContentLength()).isZero();

    assertThat(portfolioLogoRepository.count()).isEqualTo(count);
  }

  private ResultActions putLogo(long portfolioId, byte[] logoBytes) throws Exception {
    return mockMvc.perform(put(String.format(ENDPOINT, portfolioId)).contentType(MediaType.IMAGE_PNG).content(logoBytes));
  }
}
