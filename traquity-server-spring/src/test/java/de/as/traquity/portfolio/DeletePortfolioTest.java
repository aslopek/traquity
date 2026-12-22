package de.as.traquity.portfolio;

import static integration.SecurityIds.AMZN;
import static java.time.Month.JULY;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import de.as.traquity.price.security.historical.HistoricalSecurityPrice;
import integration.IntegrationTest;
import integration.sql.TestDataQuery;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;

@IntegrationTest
class DeletePortfolioTest {

  private static final String ENDPOINT = "/portfolios/%d";

  @Autowired
  private MockMvc mockMvc;

  @Autowired
  private PortfolioRepository portfolioRepository;


  @Test
  void deletePortfolio_empty_ok() throws Exception {
    long portfolioCount = portfolioRepository.count();
    MvcResult mvcResult = deletePortfolio(3L).andExpect(status().isNoContent()).andReturn();
    assertThat(mvcResult.getResponse().getContentLength()).isZero();
    assertThat(portfolioRepository.count()).isEqualTo(portfolioCount - 1);
    assertThat(portfolioRepository.existsById(3L)).isFalse();
  }

  @Test
  void deletePortfolio_transactionsAreRemoved() throws Exception {
    long totalTransactionCount = TestDataQuery.getTransactionCount();
    long transactionCountPortfolio1 = TestDataQuery.getTransactionCountByPortfolioId(1);
    deletePortfolio(1L).andExpect(status().isNoContent()).andReturn();
    assertThat(TestDataQuery.getTransactionCount()).isEqualTo(totalTransactionCount - transactionCountPortfolio1);
    assertThat(TestDataQuery.getTransactionCountByPortfolioId(1)).isZero();
  }

  @Test
  void deletePortfolio_pricesStoredFromItsTradesStay() throws Exception {
    long priceCount = TestDataQuery.getHistoricalSecurityPriceCount();
    deletePortfolio(1L).andExpect(status().isNoContent());
    HistoricalSecurityPrice stored = TestDataQuery.getHistoricalSecurityPrice(AMZN, LocalDate.of(2020, JULY, 13));
    assertThat(stored.getPrice()).isEqualByComparingTo("140.35"); // seeded, derived from transaction 1
    assertThat(stored.getCurrency()).isEqualTo("EUR");
    assertThat(stored.getDataSourceId()).isNull();
    assertThat(TestDataQuery.getHistoricalSecurityPriceCount()).isEqualTo(priceCount);
  }

  @Test
  void deletePortfolio_notFound() throws Exception {
    long portfolioCount = portfolioRepository.count();
    MvcResult mvcResult = deletePortfolio(999L).andExpect(status().isNotFound()).andReturn();
    assertThat(mvcResult.getResponse().getContentLength()).isZero();
    assertThat(portfolioRepository.count()).isEqualTo(portfolioCount);
  }

  private ResultActions deletePortfolio(long id) throws Exception {
    return mockMvc.perform(delete(String.format(ENDPOINT, id)));
  }
}
