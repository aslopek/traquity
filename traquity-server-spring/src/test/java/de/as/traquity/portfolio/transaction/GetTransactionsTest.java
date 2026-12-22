package de.as.traquity.portfolio.transaction;

import java.math.BigDecimal;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import de.as.traquity.portfolio.transaction.api.model.PaginatedTransactionReadDto;
import de.as.traquity.portfolio.transaction.api.model.TransactionReadDto;
import de.as.traquity.portfolio.transaction.api.model.TransactionTypeDto;
import integration.IntegrationTest;
import integration.PortfolioIds;
import integration.SecurityIds;
import java.time.LocalDate;
import java.time.Month;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

@IntegrationTest
class GetTransactionsTest {

  private static final String ENDPOINT = "/portfolios/%d/transactions";

  private final ObjectMapper objectMapper = new ObjectMapper().findAndRegisterModules();

  @Autowired
  private MockMvc mockMvc;

  @Test
  void getTransactions_emptyPortfolio_emptyPage() throws Exception {
    MvcResult mvcResult = getSecurities(PortfolioIds.EMPTY_PORTFOLIO, null, null).andExpect(status().isOk()).andReturn();
    PaginatedTransactionReadDto responseBody =
        objectMapper.readValue(mvcResult.getResponse().getContentAsString(), PaginatedTransactionReadDto.class);

    assertThat(responseBody.getTotal()).isZero();
    assertThat(responseBody.getCurrentPage()).isZero();
    assertThat(responseBody.getLastPage()).isZero();
    assertThat(responseBody.getItems()).isEmpty();
  }

  @Test
  void getAllTransactions_firstPortfolio_defaultPage_ok() throws Exception {
    long portfolioId = PortfolioIds.FIRST_PORTFOLIO;
    MvcResult mvcResult = getSecurities(portfolioId, null, null).andExpect(status().isOk()).andReturn();
    PaginatedTransactionReadDto responseBody =
        objectMapper.readValue(mvcResult.getResponse().getContentAsString(), PaginatedTransactionReadDto.class);

    assertThat(responseBody.getTotal()).isEqualTo(21);
    assertThat(responseBody.getCurrentPage()).isZero();
    assertThat(responseBody.getLastPage()).isEqualTo(2);
    assertThat(responseBody.getPageSize()).isEqualTo(10);
    verifyTransactionIds(List.of(1L, 2L, 3L, 4L, 5L, 6L, 7L, 8L, 10L, 11L), responseBody.getItems());

    TransactionReadDto transaction = new TransactionReadDto();
    transaction.setId(1L);
    transaction.setDate(LocalDate.of(2020, Month.JULY, 13));
    transaction.setTime("21:09:34");
    transaction.setSecurityId(SecurityIds.AMZN);
    transaction.setTransactionType(TransactionTypeDto.BUY);
    transaction.setSecurityCountOriginal(BigDecimal.valueOf(1.35));
    transaction.setSecurityCountSplitAdjusted(BigDecimal.valueOf(27.0));
    transaction.setGrossValue(BigDecimal.valueOf(3789.45));
    transaction.setTax(null);
    transaction.setFee(BigDecimal.valueOf(10.0));
    transaction.setNetValue(BigDecimal.valueOf(3799.45));
    transaction.setVersion(1L);
    assertThat(responseBody.getItems().get(0)).usingRecursiveComparison()
        .withComparatorForType(BigDecimal::compareTo, BigDecimal.class).isEqualTo(transaction);

    transaction = new TransactionReadDto();
    transaction.setId(3L);
    transaction.setDate(LocalDate.of(2020, Month.NOVEMBER, 5));
    transaction.setTime("16:19:17");
    transaction.setSecurityId(SecurityIds.NVDA);
    transaction.setTransactionType(TransactionTypeDto.SELL);
    transaction.setSecurityCountOriginal(BigDecimal.valueOf(2.16));
    transaction.setSecurityCountSplitAdjusted(BigDecimal.valueOf(8.64));
    transaction.setGrossValue(BigDecimal.valueOf(1040.04));
    transaction.setTax(BigDecimal.valueOf(23.35));
    transaction.setFee(BigDecimal.valueOf(10.0));
    transaction.setNetValue(BigDecimal.valueOf(1006.69));
    transaction.setVersion(1L);
    assertThat(responseBody.getItems().get(2)).usingRecursiveComparison()
        .withComparatorForType(BigDecimal::compareTo, BigDecimal.class).isEqualTo(transaction);

    transaction = new TransactionReadDto();
    transaction.setId(8L);
    transaction.setDate(LocalDate.of(2020, Month.DECEMBER, 31));
    transaction.setTime(null);
    transaction.setSecurityId(SecurityIds.NVDA);
    transaction.setTransactionType(TransactionTypeDto.DIVIDEND);
    transaction.setSecurityCountOriginal(BigDecimal.valueOf(2.16));
    transaction.setSecurityCountSplitAdjusted(BigDecimal.valueOf(8.64));
    transaction.setGrossValue(BigDecimal.valueOf(0.28));
    transaction.setTax(BigDecimal.valueOf(0.07));
    transaction.setFee(null);
    transaction.setNetValue(BigDecimal.valueOf(0.21));
    transaction.setVersion(1L);
    assertThat(responseBody.getItems().get(7)).usingRecursiveComparison()
        .withComparatorForType(BigDecimal::compareTo, BigDecimal.class).isEqualTo(transaction);
  }

  @Test
  void getFirstPortfolio_page2_ok() throws Exception {
    long portfolioId = PortfolioIds.FIRST_PORTFOLIO;
    MvcResult mvcResult = getSecurities(portfolioId, 1, null).andExpect(status().isOk()).andReturn();
    PaginatedTransactionReadDto responseBody =
        objectMapper.readValue(mvcResult.getResponse().getContentAsString(), PaginatedTransactionReadDto.class);

    assertThat(responseBody.getTotal()).isEqualTo(21);
    assertThat(responseBody.getCurrentPage()).isOne();
    assertThat(responseBody.getLastPage()).isEqualTo(2);
    assertThat(responseBody.getPageSize()).isEqualTo(10);
    verifyTransactionIds(List.of(12L, 14L, 15L, 16L, 19L, 39L, 24L, 25L, 26L, 31L), responseBody.getItems());

    TransactionReadDto transaction = new TransactionReadDto();
    transaction.setId(31L);
    transaction.setDate(LocalDate.of(2023, Month.DECEMBER, 6));
    transaction.setTime(null);
    transaction.setSecurityId(SecurityIds.LVMH);
    transaction.setTransactionType(TransactionTypeDto.SPECIAL_DIVIDEND);
    transaction.setSecurityCountOriginal(BigDecimal.valueOf(4.25));
    transaction.setSecurityCountSplitAdjusted(null);
    transaction.setGrossValue(BigDecimal.valueOf(21.68));
    transaction.setTax(BigDecimal.valueOf(5.72));
    transaction.setFee(null);
    transaction.setNetValue(BigDecimal.valueOf(15.96));
    transaction.setVersion(0L);
    assertThat(responseBody.getItems().get(9)).usingRecursiveComparison()
        .withComparatorForType(BigDecimal::compareTo, BigDecimal.class).isEqualTo(transaction);
  }

  @Test
  void getFirstPortfolio_largerPageSize_ok() throws Exception {
    long portfolioId = PortfolioIds.FIRST_PORTFOLIO;
    int pageSize = 18;
    MvcResult mvcResult = getSecurities(portfolioId, null, pageSize).andExpect(status().isOk()).andReturn();
    PaginatedTransactionReadDto responseBody =
        objectMapper.readValue(mvcResult.getResponse().getContentAsString(), PaginatedTransactionReadDto.class);

    assertThat(responseBody.getTotal()).isEqualTo(21);
    assertThat(responseBody.getCurrentPage()).isZero();
    assertThat(responseBody.getLastPage()).isOne();
    assertThat(responseBody.getPageSize()).isEqualTo(pageSize);
    verifyTransactionIds(List.of(1L, 2L, 3L, 4L, 5L, 6L, 7L, 8L, 10L, 11L, 12L, 14L, 15L, 16L, 19L, 39L, 24L, 25L),
        responseBody.getItems());

    TransactionReadDto transaction = new TransactionReadDto();
    transaction.setId(25L);
    transaction.setDate(LocalDate.of(2023, Month.NOVEMBER, 27));
    transaction.setTime("13:26:43");
    transaction.setSecurityId(SecurityIds.LVMH);
    transaction.setTransactionType(TransactionTypeDto.BUY);
    transaction.setSecurityCountOriginal(BigDecimal.valueOf(2.55));
    transaction.setSecurityCountSplitAdjusted(null);
    transaction.setGrossValue(BigDecimal.valueOf(1791.38));
    transaction.setTax(BigDecimal.valueOf(5.37));
    transaction.setFee(BigDecimal.valueOf(10.0));
    transaction.setNetValue(BigDecimal.valueOf(1806.75));
    transaction.setVersion(0L);
    assertThat(responseBody.getItems().get(17)).usingRecursiveComparison()
        .withComparatorForType(BigDecimal::compareTo, BigDecimal.class).isEqualTo(transaction);
  }

  @Test
  void getFirstPortfolio_allTransactionsInOnePage_ok() throws Exception {
    long portfolioId = PortfolioIds.FIRST_PORTFOLIO;
    int pageSize = 50;
    MvcResult mvcResult = getSecurities(portfolioId, null, pageSize).andExpect(status().isOk()).andReturn();
    PaginatedTransactionReadDto responseBody =
        objectMapper.readValue(mvcResult.getResponse().getContentAsString(), PaginatedTransactionReadDto.class);

    assertThat(responseBody.getTotal()).isEqualTo(21);
    assertThat(responseBody.getCurrentPage()).isZero();
    assertThat(responseBody.getLastPage()).isZero();
    assertThat(responseBody.getPageSize()).isEqualTo(pageSize);
    verifyTransactionIds(
        List.of(1L, 2L, 3L, 4L, 5L, 6L, 7L, 8L, 10L, 11L, 12L, 14L, 15L, 16L, 19L, 39L, 24L, 25L, 26L, 31L, 32L),
        responseBody.getItems());

    TransactionReadDto transaction = new TransactionReadDto();
    transaction.setId(32L);
    transaction.setDate(LocalDate.of(2024, Month.JANUARY, 2));
    transaction.setTime(null);
    transaction.setSecurityId(SecurityIds.NVDA);
    transaction.setTransactionType(TransactionTypeDto.SPECIAL_DIVIDEND);
    transaction.setSecurityCountOriginal(BigDecimal.valueOf(21.6));
    transaction.setSecurityCountSplitAdjusted(null);
    transaction.setGrossValue(BigDecimal.valueOf(8.64));
    transaction.setTax(BigDecimal.valueOf(2.28));
    transaction.setFee(null);
    transaction.setNetValue(BigDecimal.valueOf(6.36));
    transaction.setVersion(0L);
    assertThat(responseBody.getItems().get(20)).usingRecursiveComparison()
        .withComparatorForType(BigDecimal::compareTo, BigDecimal.class).isEqualTo(transaction);
  }

  @Test
  void getFirstPortfolio_smallerPageSize_ok() throws Exception {
    long portfolioId = PortfolioIds.FIRST_PORTFOLIO;
    int pageSize = 3;
    MvcResult mvcResult = getSecurities(portfolioId, null, pageSize).andExpect(status().isOk()).andReturn();
    PaginatedTransactionReadDto responseBody =
        objectMapper.readValue(mvcResult.getResponse().getContentAsString(), PaginatedTransactionReadDto.class);

    assertThat(responseBody.getTotal()).isEqualTo(21);
    assertThat(responseBody.getCurrentPage()).isZero();
    assertThat(responseBody.getLastPage()).isEqualTo(6);
    assertThat(responseBody.getPageSize()).isEqualTo(pageSize);
    verifyTransactionIds(List.of(1L, 2L, 3L), responseBody.getItems());

    TransactionReadDto transaction = new TransactionReadDto();
    transaction.setId(1L);
    transaction.setDate(LocalDate.of(2020, Month.JULY, 13));
    transaction.setTime("21:09:34");
    transaction.setSecurityId(SecurityIds.AMZN);
    transaction.setTransactionType(TransactionTypeDto.BUY);
    transaction.setSecurityCountOriginal(BigDecimal.valueOf(1.35));
    transaction.setSecurityCountSplitAdjusted(BigDecimal.valueOf(27.0));
    transaction.setGrossValue(BigDecimal.valueOf(3789.45));
    transaction.setTax(null);
    transaction.setFee(BigDecimal.valueOf(10.0));
    transaction.setNetValue(BigDecimal.valueOf(3799.45));
    transaction.setVersion(1L);
    assertThat(responseBody.getItems().get(0)).usingRecursiveComparison()
        .withComparatorForType(BigDecimal::compareTo, BigDecimal.class).isEqualTo(transaction);
  }

  @Test
  void getFirstPortfolio_specifyPageNumberAndSize_ok() throws Exception {
    long portfolioId = PortfolioIds.FIRST_PORTFOLIO;
    int page = 3;
    int pageSize = 4;
    MvcResult mvcResult = getSecurities(portfolioId, page, pageSize).andExpect(status().isOk()).andReturn();
    PaginatedTransactionReadDto responseBody =
        objectMapper.readValue(mvcResult.getResponse().getContentAsString(), PaginatedTransactionReadDto.class);

    assertThat(responseBody.getTotal()).isEqualTo(21);
    assertThat(responseBody.getCurrentPage()).isEqualTo(page);
    assertThat(responseBody.getLastPage()).isEqualTo(5);
    assertThat(responseBody.getPageSize()).isEqualTo(pageSize);
    verifyTransactionIds(List.of(15L, 16L, 19L, 39L), responseBody.getItems());

    TransactionReadDto transaction = new TransactionReadDto();
    transaction.setId(16L);
    transaction.setDate(LocalDate.of(2021, Month.SEPTEMBER, 27));
    transaction.setTime(null);
    transaction.setSecurityId(SecurityIds.NVDA);
    transaction.setTransactionType(TransactionTypeDto.DIVIDEND);
    transaction.setSecurityCountOriginal(BigDecimal.valueOf(21.6));
    transaction.setSecurityCountSplitAdjusted(null);
    transaction.setGrossValue(BigDecimal.valueOf(0.73));
    transaction.setTax(BigDecimal.valueOf(0.19));
    transaction.setFee(null);
    transaction.setNetValue(BigDecimal.valueOf(0.54));
    transaction.setVersion(0L);
    assertThat(responseBody.getItems().get(1)).usingRecursiveComparison()
        .withComparatorForType(BigDecimal::compareTo, BigDecimal.class).isEqualTo(transaction);
  }

  @Test
  void getEtfPortfolio_defaultPage_ok() throws Exception {
    long portfolioId = PortfolioIds.ETF_PORTFOLIO;
    MvcResult mvcResult = getSecurities(portfolioId, null, null).andExpect(status().isOk()).andReturn();
    PaginatedTransactionReadDto responseBody =
        objectMapper.readValue(mvcResult.getResponse().getContentAsString(), PaginatedTransactionReadDto.class);

    assertThat(responseBody.getTotal()).isEqualTo(4);
    assertThat(responseBody.getCurrentPage()).isZero();
    assertThat(responseBody.getLastPage()).isZero();
    assertThat(responseBody.getPageSize()).isEqualTo(10);
    verifyTransactionIds(List.of(27L, 28L, 30L, 29L), responseBody.getItems());

    TransactionReadDto transaction = new TransactionReadDto();
    transaction.setId(28L);
    transaction.setDate(LocalDate.of(2023, Month.DECEMBER, 22));
    transaction.setTime("12:44:46");
    transaction.setSecurityId(SecurityIds.VNGGF);
    transaction.setTransactionType(TransactionTypeDto.BUY);
    transaction.setSecurityCountOriginal(BigDecimal.valueOf(16.849));
    transaction.setSecurityCountSplitAdjusted(null);
    transaction.setGrossValue(BigDecimal.valueOf(949.96));
    transaction.setTax(null);
    transaction.setFee(null);
    transaction.setNetValue(BigDecimal.valueOf(949.96));
    transaction.setVersion(0L);
    assertThat(responseBody.getItems().get(1)).usingRecursiveComparison()
        .withComparatorForType(BigDecimal::compareTo, BigDecimal.class).isEqualTo(transaction);

    transaction = new TransactionReadDto();
    transaction.setId(30L);
    transaction.setDate(LocalDate.of(2024, Month.JANUARY, 2));
    transaction.setTime(null);
    transaction.setSecurityId(SecurityIds.VNGGF);
    transaction.setTransactionType(TransactionTypeDto.TAX);
    transaction.setSecurityCountOriginal(BigDecimal.valueOf(34.318));
    transaction.setSecurityCountSplitAdjusted(null);
    transaction.setGrossValue(BigDecimal.valueOf(7.89));
    transaction.setTax(null);
    transaction.setFee(null);
    transaction.setNetValue(BigDecimal.valueOf(7.89));
    transaction.setVersion(0L);
    assertThat(responseBody.getItems().get(2)).usingRecursiveComparison()
        .withComparatorForType(BigDecimal::compareTo, BigDecimal.class).isEqualTo(transaction);
  }

  @Test
  void getFirstPortfolio_sellTransactions_defaultPage_ok() throws Exception {
    long portfolioId = PortfolioIds.FIRST_PORTFOLIO;
    List<TransactionTypeDto> transactionTypes = List.of(TransactionTypeDto.SELL);
    MvcResult mvcResult = getSecurities(portfolioId, null, null, transactionTypes).andExpect(status().isOk()).andReturn();
    PaginatedTransactionReadDto responseBody =
        objectMapper.readValue(mvcResult.getResponse().getContentAsString(), PaginatedTransactionReadDto.class);

    assertThat(responseBody.getTotal()).isEqualTo(3);
    assertThat(responseBody.getCurrentPage()).isZero();
    assertThat(responseBody.getLastPage()).isZero();
    assertThat(responseBody.getPageSize()).isEqualTo(10);
    verifyTransactionIds(List.of(3L, 4L, 11L), responseBody.getItems());

    TransactionReadDto transaction = new TransactionReadDto();
    transaction.setId(11L);
    transaction.setDate(LocalDate.of(2021, Month.APRIL, 13));
    transaction.setTime("11:48:34");
    transaction.setSecurityId(SecurityIds.HAG);
    transaction.setTransactionType(TransactionTypeDto.SELL);
    transaction.setSecurityCountOriginal(BigDecimal.valueOf(120.0));
    transaction.setSecurityCountSplitAdjusted(null);
    transaction.setGrossValue(BigDecimal.valueOf(1764.0));
    transaction.setTax(BigDecimal.valueOf(6.42));
    transaction.setFee(BigDecimal.valueOf(10.0));
    transaction.setNetValue(BigDecimal.valueOf(1747.58));
    transaction.setVersion(0L);
    assertThat(responseBody.getItems().get(2)).usingRecursiveComparison()
        .withComparatorForType(BigDecimal::compareTo, BigDecimal.class).isEqualTo(transaction);
  }

  @Test
  void getFirstPortfolio_sellAndDividendTransactions_defaultPage_ok() throws Exception {
    long portfolioId = PortfolioIds.FIRST_PORTFOLIO;
    List<TransactionTypeDto> transactionTypes = List.of(TransactionTypeDto.SELL, TransactionTypeDto.DIVIDEND);
    MvcResult mvcResult = getSecurities(portfolioId, null, null, transactionTypes).andExpect(status().isOk()).andReturn();
    PaginatedTransactionReadDto responseBody =
        objectMapper.readValue(mvcResult.getResponse().getContentAsString(), PaginatedTransactionReadDto.class);

    assertThat(responseBody.getTotal()).isEqualTo(10);
    assertThat(responseBody.getCurrentPage()).isZero();
    assertThat(responseBody.getLastPage()).isZero();
    assertThat(responseBody.getPageSize()).isEqualTo(10);
    verifyTransactionIds(List.of(3L, 4L, 8L, 10L, 11L, 14L, 16L, 19L, 39L, 26L), responseBody.getItems());

    TransactionReadDto transaction = new TransactionReadDto();
    transaction.setId(8L);
    transaction.setDate(LocalDate.of(2020, Month.DECEMBER, 31));
    transaction.setTime(null);
    transaction.setSecurityId(SecurityIds.NVDA);
    transaction.setTransactionType(TransactionTypeDto.DIVIDEND);
    transaction.setSecurityCountOriginal(BigDecimal.valueOf(2.16));
    transaction.setSecurityCountSplitAdjusted(BigDecimal.valueOf(8.64));
    transaction.setGrossValue(BigDecimal.valueOf(0.28));
    transaction.setTax(BigDecimal.valueOf(0.07));
    transaction.setFee(null);
    transaction.setNetValue(BigDecimal.valueOf(0.21));
    transaction.setVersion(1L);
    assertThat(responseBody.getItems().get(2)).usingRecursiveComparison()
        .withComparatorForType(BigDecimal::compareTo, BigDecimal.class).isEqualTo(transaction);
  }

  @Test
  void getFirstPortfolio_sellAndDividendTransactions_specificPage_ok() throws Exception {
    long portfolioId = PortfolioIds.FIRST_PORTFOLIO;
    int page = 1;
    int pageSize = 4;
    List<TransactionTypeDto> transactionTypes = List.of(TransactionTypeDto.SELL, TransactionTypeDto.DIVIDEND);
    MvcResult mvcResult =
        getSecurities(portfolioId, page, pageSize, transactionTypes).andExpect(status().isOk()).andReturn();
    PaginatedTransactionReadDto responseBody =
        objectMapper.readValue(mvcResult.getResponse().getContentAsString(), PaginatedTransactionReadDto.class);

    assertThat(responseBody.getTotal()).isEqualTo(10);
    assertThat(responseBody.getCurrentPage()).isEqualTo(page);
    assertThat(responseBody.getLastPage()).isEqualTo(2);
    assertThat(responseBody.getPageSize()).isEqualTo(pageSize);
    verifyTransactionIds(List.of(11L, 14L, 16L, 19L), responseBody.getItems());

    TransactionReadDto transaction = new TransactionReadDto();
    transaction.setId(14L);
    transaction.setDate(LocalDate.of(2021, Month.JULY, 5));
    transaction.setTime(null);
    transaction.setSecurityId(SecurityIds.NVDA);
    transaction.setTransactionType(TransactionTypeDto.DIVIDEND);
    transaction.setSecurityCountOriginal(BigDecimal.valueOf(2.16));
    transaction.setSecurityCountSplitAdjusted(BigDecimal.valueOf(8.64));
    transaction.setGrossValue(BigDecimal.valueOf(0.3));
    transaction.setTax(BigDecimal.valueOf(0.07));
    transaction.setFee(null);
    transaction.setNetValue(BigDecimal.valueOf(0.23));
    transaction.setVersion(1L);
    assertThat(responseBody.getItems().get(1)).usingRecursiveComparison()
        .withComparatorForType(BigDecimal::compareTo, BigDecimal.class).isEqualTo(transaction);
  }

  @Test
  void getFirstPortfolio_FirstPage_reverseOrder_ok() throws Exception {
    long portfolioId = PortfolioIds.FIRST_PORTFOLIO;
    MvcResult mvcResult = mockMvc.perform(get(String.format(ENDPOINT, portfolioId)).queryParam("order", "DESC"))
        .andExpect(status().isOk()).andReturn();
    PaginatedTransactionReadDto responseBody =
        objectMapper.readValue(mvcResult.getResponse().getContentAsString(), PaginatedTransactionReadDto.class);

    assertThat(responseBody.getTotal()).isEqualTo(21);
    assertThat(responseBody.getCurrentPage()).isZero();
    assertThat(responseBody.getLastPage()).isEqualTo(2);
    assertThat(responseBody.getPageSize()).isEqualTo(10);
    verifyTransactionIds(List.of(32L, 31L, 26L, 25L, 24L, 39L, 19L, 16L, 15L, 14L), responseBody.getItems());
  }

  @Test
  void getFirstPortfolio_FirstPage_startDate_ok() throws Exception {
    long portfolioId = PortfolioIds.FIRST_PORTFOLIO;
    MvcResult mvcResult = mockMvc.perform(get(String.format(ENDPOINT, portfolioId)).queryParam("startDate", "2023-08-01"))
        .andExpect(status().isOk()).andReturn();
    PaginatedTransactionReadDto responseBody =
        objectMapper.readValue(mvcResult.getResponse().getContentAsString(), PaginatedTransactionReadDto.class);

    assertThat(responseBody.getTotal()).isEqualTo(5);
    assertThat(responseBody.getCurrentPage()).isZero();
    assertThat(responseBody.getLastPage()).isZero();
    assertThat(responseBody.getPageSize()).isEqualTo(10);
    verifyTransactionIds(List.of(24L, 25L, 26L, 31L, 32L), responseBody.getItems());
  }

  @Test
  void getFirstPortfolio_FirstPage_endDate_ok() throws Exception {
    long portfolioId = PortfolioIds.FIRST_PORTFOLIO;
    MvcResult mvcResult = mockMvc.perform(get(String.format(ENDPOINT, portfolioId)).queryParam("endDate", "2021-01-01"))
        .andExpect(status().isOk()).andReturn();
    PaginatedTransactionReadDto responseBody =
        objectMapper.readValue(mvcResult.getResponse().getContentAsString(), PaginatedTransactionReadDto.class);

    assertThat(responseBody.getTotal()).isEqualTo(8);
    assertThat(responseBody.getCurrentPage()).isZero();
    assertThat(responseBody.getLastPage()).isZero();
    assertThat(responseBody.getPageSize()).isEqualTo(10);
    verifyTransactionIds(List.of(1L, 2L, 3L, 4L, 5L, 6L, 7L, 8L), responseBody.getItems());
  }

  @Test
  void getFirstPortfolio_FirstPage_filterSecurityIds_ok() throws Exception {
    long portfolioId = PortfolioIds.FIRST_PORTFOLIO;
    MvcResult mvcResult = mockMvc.perform(
        get(String.format(ENDPOINT, portfolioId)).queryParam("securityIds", Long.toString(SecurityIds.AMZN),
            Long.toString(SecurityIds.NVDA))).andExpect(status().isOk()).andReturn();
    PaginatedTransactionReadDto responseBody =
        objectMapper.readValue(mvcResult.getResponse().getContentAsString(), PaginatedTransactionReadDto.class);

    assertThat(responseBody.getTotal()).isEqualTo(15);
    assertThat(responseBody.getCurrentPage()).isZero();
    assertThat(responseBody.getLastPage()).isOne();
    assertThat(responseBody.getPageSize()).isEqualTo(10);
    verifyTransactionIds(List.of(1L, 2L, 3L, 4L, 5L, 6L, 8L, 10L, 12L, 14L), responseBody.getItems());
  }

  @Test
  void getFirstPortfolio_allFilters_desc_ok() throws Exception {
    long portfolioId = PortfolioIds.FIRST_PORTFOLIO;
    MvcResult mvcResult = mockMvc.perform(
            get(String.format(ENDPOINT, portfolioId)).queryParam("order", "DESC").queryParam("startDate", "2023-01-01")
                .queryParam("endDate", "2023-12-12")
                .queryParam("securityIds", Long.toString(SecurityIds.LVMH), Long.toString(SecurityIds.HAG))
                .queryParam("transactionTypes", TransactionTypeDto.DIVIDEND.name(), TransactionTypeDto.BUY.name()))
        .andExpect(status().isOk()).andReturn();
    PaginatedTransactionReadDto responseBody =
        objectMapper.readValue(mvcResult.getResponse().getContentAsString(), PaginatedTransactionReadDto.class);

    assertThat(responseBody.getTotal()).isEqualTo(3);
    assertThat(responseBody.getCurrentPage()).isZero();
    assertThat(responseBody.getLastPage()).isZero();
    assertThat(responseBody.getPageSize()).isEqualTo(10);
    verifyTransactionIds(List.of(26L, 25L, 24L), responseBody.getItems());
  }

  @Test
  void getFirstPortfolio_taxTransactions_emptyPage() throws Exception {
    long portfolioId = PortfolioIds.FIRST_PORTFOLIO;
    List<TransactionTypeDto> transactionTypes = List.of(TransactionTypeDto.TAX);
    MvcResult mvcResult =
        getSecurities(portfolioId, null, null, transactionTypes).andExpect(status().isOk()).andReturn();
    PaginatedTransactionReadDto responseBody =
        objectMapper.readValue(mvcResult.getResponse().getContentAsString(), PaginatedTransactionReadDto.class);

    assertThat(responseBody.getTotal()).isZero();
    assertThat(responseBody.getLastPage()).isZero();
    assertThat(responseBody.getItems()).isEmpty();
  }

  @Test
  void getFirstPortfolio_emptyTransactionTypes_badRequest() throws Exception {
    long portfolioId = PortfolioIds.FIRST_PORTFOLIO;
    List<TransactionTypeDto> transactionTypes = List.of();
    MvcResult mvcResult =
        getSecurities(portfolioId, null, null, transactionTypes).andExpect(status().isBadRequest()).andReturn();
    assertThat(mvcResult.getResponse().getContentLength()).isZero();
  }

  @Test
  void getFirstPortfolio_emptySecurityIds_badRequest() throws Exception {
    long portfolioId = PortfolioIds.FIRST_PORTFOLIO;
    MvcResult mvcResult = mockMvc.perform(get(String.format(ENDPOINT, portfolioId)).queryParam("securityIds", ""))
        .andExpect(status().isBadRequest()).andReturn();
    assertThat(mvcResult.getResponse().getContentLength()).isZero();
  }

  @Test
  void getFirstPortfolio_startDateAfterEndDate_badRequest() throws Exception {
    long portfolioId = PortfolioIds.FIRST_PORTFOLIO;
    MvcResult mvcResult = mockMvc.perform(
            get(String.format(ENDPOINT, portfolioId)).queryParam("startDate", "2023-01-01").queryParam("endDate", "2022-01-01"))
        .andExpect(status().isBadRequest()).andReturn();
    assertThat(mvcResult.getResponse().getContentLength()).isZero();
  }

  @Test
  void pageSizeIsZero_badRequest() throws Exception {
    MvcResult mvcResult = getSecurities(PortfolioIds.FIRST_PORTFOLIO, null, 0).andExpect(status().isBadRequest()).andReturn();
    assertThat(mvcResult.getResponse().getContentLength()).isZero();
  }

  @Test
  void pageSizeIsNegative_badRequest() throws Exception {
    MvcResult mvcResult = getSecurities(PortfolioIds.FIRST_PORTFOLIO, null, -1).andExpect(status().isBadRequest()).andReturn();
    assertThat(mvcResult.getResponse().getContentLength()).isZero();
  }

  @Test
  void pageIsNegative_badRequest() throws Exception {
    MvcResult mvcResult = getSecurities(PortfolioIds.FIRST_PORTFOLIO, -1, null).andExpect(status().isBadRequest()).andReturn();
    assertThat(mvcResult.getResponse().getContentLength()).isZero();
  }

  @Test
  void pageAndPageSizeAreNegative_badRequest() throws Exception {
    MvcResult mvcResult = getSecurities(PortfolioIds.FIRST_PORTFOLIO, -1, -1).andExpect(status().isBadRequest()).andReturn();
    assertThat(mvcResult.getResponse().getContentLength()).isZero();
  }

  @Test
  void portfolioDoesNotExist_notFound() throws Exception {
    MvcResult mvcResult = getSecurities(999, null, null).andExpect(status().isNotFound()).andReturn();
    assertThat(mvcResult.getResponse().getContentLength()).isZero();
  }

  private ResultActions getSecurities(long portfolioId, Integer page, Integer pageSize) throws Exception {
    MockHttpServletRequestBuilder requestBuilder = get(String.format(ENDPOINT, portfolioId));
    if (page != null) {
      requestBuilder = requestBuilder.param("page", page.toString());
    }
    if (pageSize != null) {
      requestBuilder = requestBuilder.param("pageSize", pageSize.toString());
    }
    return mockMvc.perform(requestBuilder);
  }

  private ResultActions getSecurities(long portfolioId, Integer page, Integer pageSize,
                                      List<TransactionTypeDto> transactionTypes) throws Exception {
    MockHttpServletRequestBuilder requestBuilder = get(String.format(ENDPOINT, portfolioId));
    if (page != null) {
      requestBuilder = requestBuilder.param("page", page.toString());
    }
    if (pageSize != null) {
      requestBuilder = requestBuilder.param("pageSize", pageSize.toString());
    }
    if (transactionTypes.isEmpty()) {
      requestBuilder = requestBuilder.param("transactionTypes", "");
    } else {
      requestBuilder = requestBuilder.param("transactionTypes",
          transactionTypes.stream().map(TransactionTypeDto::name).toArray(String[]::new));
    }
    return mockMvc.perform(requestBuilder);
  }

  private void verifyTransactionIds(List<Long> expectedTransactionIds, List<TransactionReadDto> transactions) {
    assertThat(transactions).hasSize(expectedTransactionIds.size());
    for (int i = 0; i < expectedTransactionIds.size(); i++) {
      assertThat(transactions.get(i).getId()).isEqualTo(expectedTransactionIds.get(i));
    }
  }
}
