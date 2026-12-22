package de.as.traquity.portfolio.holding;

import java.math.BigDecimal;

import static integration.SecurityIds.AMZN;
import static integration.SecurityIds.GOOG;
import static integration.SecurityIds.GOOGL;
import static integration.SecurityIds.HAG;
import static integration.SecurityIds.LVMH;
import static integration.SecurityIds.NVDA;
import static integration.SecurityIds.O;
import static integration.SecurityIds.PINS;
import static integration.SecurityIds.VNGGF;
import static integration.SecurityIds.VW_STAMM;
import static integration.SecurityIds.VW_VZ;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import de.as.traquity.portfolio.holding.api.model.PortfolioCompositionDto;
import de.as.traquity.portfolio.holding.api.model.PortfolioHoldingDto;
import integration.IntegrationTest;
import java.util.List;
import org.assertj.core.data.Offset;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;

@IntegrationTest
class PortfolioHoldingTest {

  private static final String ENDPOINT = "/portfolio-holdings?portfolioIds=%s";
  private static final Offset<Double> ACCURACY_ONE_THOUSANDTH = Offset.strictOffset(0.001);
  private static final Offset<Double> ACCURACY_ONE_HUNDREDTH = Offset.offset(0.01);
  private static final Offset<Double> PERCENTAGE_ACCURACY_ONE_THOUSANDTH = Offset.strictOffset(0.00001);
  private static final Offset<Double> PERCENTAGE_ACCURACY_ONE_HUNDREDTH = Offset.offset(0.0001);

  private final ObjectMapper objectMapper = new ObjectMapper().findAndRegisterModules();

  @Autowired
  private MockMvc mockMvc;

  @Test
  void getPortfolioHoldings_empty_ok() throws Exception {
    MvcResult result = getPortfolioHoldings("3").andExpect(status().isOk()).andReturn();
    PortfolioCompositionDto responseBody = objectMapper.readValue(result.getResponse().getContentAsString(),
        PortfolioCompositionDto.class);
    assertThat(responseBody.getCurrency()).isEqualTo("EUR");
    assertThat(responseBody.getPurchaseValueAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(0.0));
    assertThat(responseBody.getMarketValueAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(0.0));
    assertThat(responseBody.getReturnAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(0.0));
    assertThat(responseBody.getReturnRelative()).isEqualByComparingTo("0");
    List<PortfolioHoldingDto> holdings = responseBody.getHoldings();
    assertThat(holdings).isEmpty();
  }

  @Test
  void getPortfolioHoldings_doesNotExist_badRequest() throws Exception {
    MvcResult result = getPortfolioHoldings("999").andExpect(status().isBadRequest()).andReturn();
    assertThat(result.getResponse().getContentLength()).isZero();
  }

  @Test
  void getPortfolioHoldings_noPortfoliosSupplied_badRequest() throws Exception {
    MvcResult result = getPortfolioHoldings("").andExpect(status().isBadRequest()).andReturn();
    assertThat(result.getResponse().getContentLength()).isZero();
  }

  @Test
  void getPortfolioHoldings_firstPortfolio_ok() throws Exception {
    MvcResult result = getPortfolioHoldings("1").andExpect(status().isOk()).andReturn();
    PortfolioCompositionDto responseBody = objectMapper.readValue(result.getResponse().getContentAsString(),
        PortfolioCompositionDto.class);
    assertThat(responseBody.getCurrency()).isEqualTo("EUR");
    assertThat(responseBody.getPurchaseValueAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(13633.71));
    // 7483.32 (Amazon) + 3865.536 (Nvidia) + 2985.63333 (LVMH)
    assertThat(responseBody.getMarketValueAbsolute().doubleValue()).isCloseTo(14334.48933, ACCURACY_ONE_THOUSANDTH);
    assertThat(responseBody.getReturnAbsolute().doubleValue()).isCloseTo(700.77933, ACCURACY_ONE_THOUSANDTH);
    assertThat(responseBody.getReturnRelative().doubleValue()).isCloseTo(0.0514, PERCENTAGE_ACCURACY_ONE_HUNDREDTH);

    List<PortfolioHoldingDto> holdings = responseBody.getHoldings();
    assertThat(holdings).isNotNull();
    assertThat(holdings).hasSize(3);

    PortfolioHoldingDto holding = holdings.getFirst();
    assertThat(holding.getSecurityIds()).containsExactlyInAnyOrder(AMZN);
    assertThat(holding.getDisplayName()).isEqualTo("Amazon");
    assertThat(holding.getSecurityGroupId()).isNull();
    assertThat(holding.getQuantity()).isEqualByComparingTo(BigDecimal.valueOf(54.0));
    assertThat(holding.getPurchaseValueAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(7221.16));
    assertThat(holding.getPurchaseValueRelative().doubleValue()).isCloseTo(0.5296548, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);
    assertThat(holding.getMarketValueAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(7483.32));
    assertThat(holding.getMarketValueRelative().doubleValue()).isCloseTo(0.52205, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);
    assertThat(holding.getReturnAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(262.16));
    assertThat(holding.getReturnRelative().doubleValue()).isCloseTo(0.0363044, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);

    holding = holdings.get(1);
    assertThat(holding.getSecurityIds()).containsExactlyInAnyOrder(NVDA);
    assertThat(holding.getDisplayName()).isEqualTo("Nvidia");
    assertThat(holding.getSecurityGroupId()).isNull();
    assertThat(holding.getQuantity()).isEqualByComparingTo(BigDecimal.valueOf(21.6));
    assertThat(holding.getPurchaseValueAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(3317.44));
    assertThat(holding.getPurchaseValueRelative().doubleValue()).isCloseTo(0.2433263, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);
    // 21.6 * 178.96, the price derived from the portfolio 2 buy on 2021-09-28 (transaction 17)
    assertThat(holding.getMarketValueAbsolute()).isEqualByComparingTo("3865.536");
    assertThat(holding.getMarketValueRelative().doubleValue()).isCloseTo(0.2696668, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);
    assertThat(holding.getReturnAbsolute()).isEqualByComparingTo("548.096");
    assertThat(holding.getReturnRelative().doubleValue()).isCloseTo(0.1652166, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);

    holding = holdings.get(2);
    assertThat(holding.getSecurityIds()).containsExactlyInAnyOrder(LVMH);
    assertThat(holding.getDisplayName()).isEqualTo("LVMH");
    assertThat(holding.getSecurityGroupId()).isNull();
    assertThat(holding.getQuantity()).isEqualByComparingTo(BigDecimal.valueOf(4.25));
    assertThat(holding.getPurchaseValueAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(3095.11));
    assertThat(holding.getPurchaseValueRelative().doubleValue()).isCloseTo(0.2270189, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);
    // 4.25 * 702.50196, the price derived from the sell on 2023-11-27 (transaction 25)
    assertThat(holding.getMarketValueAbsolute().doubleValue()).isCloseTo(2985.63333, ACCURACY_ONE_THOUSANDTH);
    assertThat(holding.getMarketValueRelative().doubleValue()).isCloseTo(0.2082832, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);
    assertThat(holding.getReturnAbsolute().doubleValue()).isCloseTo(-109.47667, ACCURACY_ONE_THOUSANDTH);
    assertThat(holding.getReturnRelative().doubleValue()).isCloseTo(-0.0353708, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);
  }

  @Test
  void getPortfolioHoldings_otherPortfolio_ok() throws Exception {
    MvcResult result = getPortfolioHoldings("2").andExpect(status().isOk()).andReturn();
    PortfolioCompositionDto responseBody = objectMapper.readValue(result.getResponse().getContentAsString(),
        PortfolioCompositionDto.class);
    assertThat(responseBody.getCurrency()).isEqualTo("EUR");
    assertThat(responseBody.getPurchaseValueAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(4143.28));
    assertThat(responseBody.getMarketValueAbsolute()).isEqualByComparingTo("4134.28"); // 3150 (Hensoldt) + 984.28 (Nvidia)
    assertThat(responseBody.getReturnAbsolute()).isEqualByComparingTo("-9");
    assertThat(responseBody.getReturnRelative().doubleValue()).isCloseTo(-0.0021722, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);

    List<PortfolioHoldingDto> holdings = responseBody.getHoldings();
    assertThat(holdings).isNotNull();
    assertThat(holdings).hasSize(2);

    PortfolioHoldingDto holding = holdings.getFirst();
    assertThat(holding.getSecurityIds()).containsExactlyInAnyOrder(HAG);
    assertThat(holding.getDisplayName()).isEqualTo("Hensoldt");
    assertThat(holding.getSecurityGroupId()).isNull();
    assertThat(holding.getQuantity()).isEqualByComparingTo(BigDecimal.valueOf(250.0));
    assertThat(holding.getPurchaseValueAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(3159.0));
    assertThat(holding.getPurchaseValueRelative().doubleValue()).isCloseTo(0.7624394, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);
    // 250 * 12.6, the price derived from the buy on 2022-01-19 (transaction 20)
    assertThat(holding.getMarketValueAbsolute()).isEqualByComparingTo("3150");
    assertThat(holding.getMarketValueRelative().doubleValue()).isCloseTo(0.7619223, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);
    assertThat(holding.getReturnAbsolute()).isEqualByComparingTo("-9");
    assertThat(holding.getReturnRelative().doubleValue()).isCloseTo(-0.002849, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);

    holding = holdings.get(1);
    assertThat(holding.getSecurityIds()).containsExactlyInAnyOrder(NVDA);
    assertThat(holding.getDisplayName()).isEqualTo("Nvidia");
    assertThat(holding.getSecurityGroupId()).isNull();
    assertThat(holding.getQuantity()).isEqualByComparingTo(BigDecimal.valueOf(5.5));
    assertThat(holding.getPurchaseValueAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(984.28));
    assertThat(holding.getPurchaseValueRelative().doubleValue()).isCloseTo(0.2375606, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);
    // 5.5 * 178.96, the price derived from this holding's only buy (transaction 17)
    assertThat(holding.getMarketValueAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(984.28));
    assertThat(holding.getMarketValueRelative().doubleValue()).isCloseTo(0.2380777, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);
    assertThat(holding.getReturnAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(0.0));
    assertThat(holding.getReturnRelative()).isEqualByComparingTo(BigDecimal.valueOf(0.0));
  }

  @Test
  void getPortfolioHoldings_etf_ok() throws Exception {
    MvcResult result = getPortfolioHoldings("4").andExpect(status().isOk()).andReturn();
    PortfolioCompositionDto responseBody = objectMapper.readValue(result.getResponse().getContentAsString(),
        PortfolioCompositionDto.class);
    assertThat(responseBody.getCurrency()).isEqualTo("EUR");
    assertThat(responseBody.getPurchaseValueAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(2849.82));
    // 51.063 * 56.72858, the price derived from the buy on 2024-12-22 (transaction 29)
    assertThat(responseBody.getMarketValueAbsolute().doubleValue()).isCloseTo(2896.73126, ACCURACY_ONE_THOUSANDTH);
    assertThat(responseBody.getReturnAbsolute().doubleValue()).isCloseTo(46.91126, ACCURACY_ONE_THOUSANDTH);
    assertThat(responseBody.getReturnRelative().doubleValue()).isCloseTo(0.0164611, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);

    List<PortfolioHoldingDto> holdings = responseBody.getHoldings();
    assertThat(holdings).isNotNull();
    assertThat(holdings).hasSize(1);

    PortfolioHoldingDto holding = holdings.getFirst();
    assertThat(holding.getSecurityIds()).containsExactlyInAnyOrder(VNGGF);
    assertThat(holding.getDisplayName()).isEqualTo("Vanguard FTSE All-World High Dividend Yield UCITS DIST");
    assertThat(holding.getSecurityGroupId()).isNull();
    assertThat(holding.getQuantity()).isEqualByComparingTo(BigDecimal.valueOf(51.063));
    assertThat(holding.getPurchaseValueAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(2849.82));
    assertThat(holding.getPurchaseValueRelative()).isEqualByComparingTo(BigDecimal.valueOf(1.0));
    assertThat(holding.getMarketValueAbsolute().doubleValue()).isCloseTo(2896.73126, ACCURACY_ONE_THOUSANDTH);
    assertThat(holding.getMarketValueRelative()).isEqualByComparingTo(BigDecimal.valueOf(1.0));
    assertThat(holding.getReturnAbsolute().doubleValue()).isCloseTo(46.91126, ACCURACY_ONE_THOUSANDTH);
    assertThat(holding.getReturnRelative().doubleValue()).isCloseTo(0.0164611, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);
  }

  @Test
  void getPortfolioHoldings_usdPortfolio_ok() throws Exception {
    MvcResult result = getPortfolioHoldings("5").andExpect(status().isOk()).andReturn();
    PortfolioCompositionDto responseBody = objectMapper.readValue(result.getResponse().getContentAsString(),
        PortfolioCompositionDto.class);
    assertThat(responseBody.getCurrency()).isEqualTo("USD");
    assertThat(responseBody.getPurchaseValueAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(4653.72));
    assertThat(responseBody.getMarketValueAbsolute().doubleValue()).isCloseTo(6165.66, ACCURACY_ONE_HUNDREDTH);
    assertThat(responseBody.getReturnAbsolute().doubleValue()).isCloseTo(1511.94, ACCURACY_ONE_HUNDREDTH);
    assertThat(responseBody.getReturnRelative().doubleValue()).isCloseTo(0.3249, PERCENTAGE_ACCURACY_ONE_HUNDREDTH);

    List<PortfolioHoldingDto> holdings = responseBody.getHoldings();
    assertThat(holdings).isNotNull();
    assertThat(holdings).hasSize(2);

    PortfolioHoldingDto holding = holdings.getFirst();
    assertThat(holding.getSecurityIds()).containsExactlyInAnyOrder(PINS);
    assertThat(holding.getDisplayName()).isEqualTo("Pinterest");
    assertThat(holding.getSecurityGroupId()).isNull();
    assertThat(holding.getQuantity()).isEqualByComparingTo(BigDecimal.valueOf(130.5));
    assertThat(holding.getPurchaseValueAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(3326.45));
    assertThat(holding.getPurchaseValueRelative().doubleValue()).isCloseTo(0.7147938, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);
    assertThat(holding.getMarketValueAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(4833.72));
    assertThat(holding.getMarketValueRelative().doubleValue()).isCloseTo(0.7839744, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);
    assertThat(holding.getReturnAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(1507.27));
    assertThat(holding.getReturnRelative().doubleValue()).isCloseTo(0.4531167, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);

    holding = holdings.get(1);
    assertThat(holding.getSecurityIds()).containsExactlyInAnyOrder(GOOGL);
    assertThat(holding.getDisplayName()).isEqualTo("Alphabet A");
    assertThat(holding.getSecurityGroupId()).isEqualTo(2);
    assertThat(holding.getQuantity()).isEqualByComparingTo(BigDecimal.valueOf(9.75));
    assertThat(holding.getPurchaseValueAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(1327.27));
    assertThat(holding.getPurchaseValueRelative().doubleValue()).isCloseTo(0.2852062, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);
    assertThat(holding.getMarketValueAbsolute().doubleValue()).isCloseTo(1331.94019, ACCURACY_ONE_THOUSANDTH);
    assertThat(holding.getMarketValueRelative().doubleValue()).isCloseTo(0.2160256, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);
    assertThat(holding.getReturnAbsolute().doubleValue()).isCloseTo(4.67019, ACCURACY_ONE_THOUSANDTH);
    assertThat(holding.getReturnRelative().doubleValue()).isCloseTo(0.0035186, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);
  }

  @Test
  void getPortfolioHoldings_purchaseValueZero_ok() throws Exception {
    MvcResult result = getPortfolioHoldings("9").andExpect(status().isOk()).andReturn();
    PortfolioCompositionDto responseBody = objectMapper.readValue(result.getResponse().getContentAsString(),
        PortfolioCompositionDto.class);
    assertThat(responseBody.getCurrency()).isEqualTo("EUR");
    assertThat(responseBody.getPurchaseValueAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(0.0));
    assertThat(responseBody.getMarketValueAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(5070.4));
    assertThat(responseBody.getReturnAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(5070.4));
    assertThat(responseBody.getReturnRelative()).isNull();

    List<PortfolioHoldingDto> holdings = responseBody.getHoldings();
    assertThat(holdings).isNotNull();
    assertThat(holdings).hasSize(1);

    PortfolioHoldingDto holding = holdings.getFirst();
    assertThat(holding.getSecurityIds()).containsExactlyInAnyOrder(GOOGL);
    assertThat(holding.getDisplayName()).isEqualTo("Alphabet A");
    assertThat(holding.getSecurityGroupId()).isEqualTo(2);
    assertThat(holding.getQuantity()).isEqualByComparingTo(BigDecimal.valueOf(40.0));
    assertThat(holding.getPurchaseValueAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(0.0));
    assertThat(holding.getPurchaseValueRelative()).isEqualByComparingTo(BigDecimal.valueOf(0.0));
    assertThat(holding.getMarketValueAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(5070.4));
    assertThat(holding.getMarketValueRelative()).isEqualByComparingTo(BigDecimal.valueOf(1.0));
    assertThat(holding.getReturnAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(5070.4));
    assertThat(holding.getReturnRelative()).isNull();
  }

  @Test
  void getPortfolioHoldings_groupedSecurities_ok() throws Exception {
    MvcResult result = getPortfolioHoldings("7").andExpect(status().isOk()).andReturn();
    PortfolioCompositionDto responseBody = objectMapper.readValue(result.getResponse().getContentAsString(),
        PortfolioCompositionDto.class);
    assertThat(responseBody.getCurrency()).isEqualTo("EUR");
    assertThat(responseBody.getPurchaseValueAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(7248.74));
    assertThat(responseBody.getMarketValueAbsolute().doubleValue()).isCloseTo(7296.68, ACCURACY_ONE_HUNDREDTH);
    assertThat(responseBody.getReturnAbsolute().doubleValue()).isCloseTo(47.94, ACCURACY_ONE_HUNDREDTH);
    assertThat(responseBody.getReturnRelative().doubleValue()).isCloseTo(0.0066, PERCENTAGE_ACCURACY_ONE_HUNDREDTH);

    List<PortfolioHoldingDto> holdings = responseBody.getHoldings();
    assertThat(holdings).isNotNull();
    assertThat(holdings).hasSize(2);

    PortfolioHoldingDto holding = holdings.getFirst();
    assertThat(holding.getSecurityIds()).containsExactlyInAnyOrder(GOOGL, GOOG);
    assertThat(holding.getDisplayName()).isEqualTo("Alphabet");
    assertThat(holding.getSecurityGroupId()).isEqualTo(2);
    assertThat(holding.getQuantity()).isEqualByComparingTo(BigDecimal.valueOf(33.266));
    assertThat(holding.getPurchaseValueAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(4297.74));
    assertThat(holding.getPurchaseValueRelative().doubleValue()).isCloseTo(0.5928948, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);
    assertThat(holding.getMarketValueAbsolute().doubleValue()).isCloseTo(4228.20616, ACCURACY_ONE_THOUSANDTH);
    assertThat(holding.getMarketValueRelative().doubleValue()).isCloseTo(0.5794698, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);
    assertThat(holding.getReturnAbsolute().doubleValue()).isCloseTo(-69.53384, ACCURACY_ONE_THOUSANDTH);
    assertThat(holding.getReturnRelative().doubleValue()).isCloseTo(-0.0161792, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);

    holding = holdings.get(1);
    assertThat(holding.getSecurityIds()).containsExactlyInAnyOrder(VW_VZ, VW_STAMM);
    assertThat(holding.getDisplayName()).isEqualTo("Volkswagen");
    assertThat(holding.getSecurityGroupId()).isEqualTo(1);
    assertThat(holding.getQuantity()).isEqualByComparingTo(BigDecimal.valueOf(27.0));
    assertThat(holding.getPurchaseValueAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(2951.0));
    assertThat(holding.getPurchaseValueRelative().doubleValue()).isCloseTo(0.4071052, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);
    assertThat(holding.getMarketValueAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(3068.475));
    assertThat(holding.getMarketValueRelative().doubleValue()).isCloseTo(0.4205302, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);
    assertThat(holding.getReturnAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(117.475));
    assertThat(holding.getReturnRelative().doubleValue()).isCloseTo(0.0398085, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);
  }

  @Test
  void getPortfolioHoldings_ungroupedSecurities_ok() throws Exception {
    MvcResult result = getPortfolioHoldings("8").andExpect(status().isOk()).andReturn();
    PortfolioCompositionDto responseBody = objectMapper.readValue(result.getResponse().getContentAsString(),
        PortfolioCompositionDto.class);
    assertThat(responseBody.getCurrency()).isEqualTo("EUR");
    assertThat(responseBody.getPurchaseValueAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(3794.74));
    assertThat(responseBody.getMarketValueAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(5379.42));
    assertThat(responseBody.getReturnAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(1584.68));
    assertThat(responseBody.getReturnRelative().doubleValue()).isCloseTo(0.4176, PERCENTAGE_ACCURACY_ONE_HUNDREDTH);

    List<PortfolioHoldingDto> holdings = responseBody.getHoldings();
    assertThat(holdings).isNotNull();
    assertThat(holdings).hasSize(2);

    PortfolioHoldingDto holding = holdings.getFirst();
    assertThat(holding.getSecurityIds()).containsExactlyInAnyOrder(GOOGL);
    assertThat(holding.getDisplayName()).isEqualTo("Alphabet A");
    assertThat(holding.getSecurityGroupId()).isEqualTo(2);
    assertThat(holding.getQuantity()).isEqualByComparingTo(BigDecimal.valueOf(34.5));
    assertThat(holding.getPurchaseValueAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(2904.55));
    assertThat(holding.getPurchaseValueRelative().doubleValue()).isCloseTo(0.7654148, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);
    assertThat(holding.getMarketValueAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(4373.22));
    assertThat(holding.getMarketValueRelative().doubleValue()).isCloseTo(0.8129538, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);
    assertThat(holding.getReturnAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(1468.67));
    assertThat(holding.getReturnRelative().doubleValue()).isCloseTo(0.5056446, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);

    holding = holdings.get(1);
    assertThat(holding.getSecurityIds()).containsExactlyInAnyOrder(VW_VZ);
    assertThat(holding.getDisplayName()).isEqualTo("Volkswagen VZ");
    assertThat(holding.getSecurityGroupId()).isEqualTo(1);
    assertThat(holding.getQuantity()).isEqualByComparingTo(BigDecimal.valueOf(9));
    assertThat(holding.getPurchaseValueAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(890.19));
    assertThat(holding.getPurchaseValueRelative().doubleValue()).isCloseTo(0.2345852, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);
    assertThat(holding.getMarketValueAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(1006.2));
    assertThat(holding.getMarketValueRelative().doubleValue()).isCloseTo(0.1870462, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);
    assertThat(holding.getReturnAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(116.01));
    assertThat(holding.getReturnRelative().doubleValue()).isCloseTo(0.1303205, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);
  }

  @Test
  void getPortfolioHoldings_consolidateGroupsAndPortfolios_ok() throws Exception {
    MvcResult result = getPortfolioHoldings("7,8").andExpect(status().isOk()).andReturn();
    PortfolioCompositionDto responseBody = objectMapper.readValue(result.getResponse().getContentAsString(),
        PortfolioCompositionDto.class);
    assertThat(responseBody.getCurrency()).isEqualTo("EUR");
    assertThat(responseBody.getPurchaseValueAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(11043.48));
    assertThat(responseBody.getMarketValueAbsolute().doubleValue()).isCloseTo(12676.10, ACCURACY_ONE_HUNDREDTH);
    assertThat(responseBody.getReturnAbsolute().doubleValue()).isCloseTo(1632.62, ACCURACY_ONE_HUNDREDTH);
    assertThat(responseBody.getReturnRelative().doubleValue()).isCloseTo(0.1478, PERCENTAGE_ACCURACY_ONE_HUNDREDTH);

    List<PortfolioHoldingDto> holdings = responseBody.getHoldings();
    assertThat(holdings).isNotNull();
    assertThat(holdings).hasSize(2);

    PortfolioHoldingDto holding = holdings.getFirst();
    assertThat(holding.getSecurityIds()).containsExactlyInAnyOrder(GOOGL, GOOG);
    assertThat(holding.getDisplayName()).isEqualTo("Alphabet");
    assertThat(holding.getSecurityGroupId()).isEqualTo(2);
    assertThat(holding.getQuantity()).isEqualByComparingTo(BigDecimal.valueOf(67.766));
    assertThat(holding.getPurchaseValueAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(7202.29));
    assertThat(holding.getPurchaseValueRelative().doubleValue()).isCloseTo(0.6521758, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);
    assertThat(holding.getMarketValueAbsolute().doubleValue()).isCloseTo(8601.42616, ACCURACY_ONE_THOUSANDTH);
    assertThat(holding.getMarketValueRelative().doubleValue()).isCloseTo(0.6785546, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);
    assertThat(holding.getReturnAbsolute().doubleValue()).isCloseTo(1399.13616, ACCURACY_ONE_THOUSANDTH);
    assertThat(holding.getReturnRelative().doubleValue()).isCloseTo(0.1942627, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);

    holding = holdings.get(1);
    assertThat(holding.getSecurityIds()).containsExactlyInAnyOrder(VW_VZ, VW_STAMM);
    assertThat(holding.getDisplayName()).isEqualTo("Volkswagen");
    assertThat(holding.getSecurityGroupId()).isEqualTo(1);
    assertThat(holding.getQuantity()).isEqualByComparingTo(BigDecimal.valueOf(36));
    assertThat(holding.getPurchaseValueAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(3841.19));
    assertThat(holding.getPurchaseValueRelative().doubleValue()).isCloseTo(0.3478242, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);
    assertThat(holding.getMarketValueAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(4074.675));
    assertThat(holding.getMarketValueRelative().doubleValue()).isCloseTo(0.3214454, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);
    assertThat(holding.getReturnAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(233.485));
    assertThat(holding.getReturnRelative().doubleValue()).isCloseTo(0.0607845, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);
  }

  @Test
  void getPortfolioHoldings_sameSecurityPurchaseValueZeroInSeveralPortfolios_ok() throws Exception {
    MvcResult result = getPortfolioHoldings("9,13").andExpect(status().isOk()).andReturn();
    PortfolioCompositionDto responseBody = objectMapper.readValue(result.getResponse().getContentAsString(),
        PortfolioCompositionDto.class);
    assertThat(responseBody.getCurrency()).isEqualTo("EUR");
    assertThat(responseBody.getPurchaseValueAbsolute()).isEqualByComparingTo("100");
    assertThat(responseBody.getMarketValueAbsolute()).isEqualByComparingTo("5308.96"); // 5197.16 (Alphabet A) + 111.8 (Volkswagen VZ)
    assertThat(responseBody.getReturnAbsolute()).isEqualByComparingTo("5208.96");
    assertThat(responseBody.getReturnRelative()).isEqualByComparingTo("52.0896");

    List<PortfolioHoldingDto> holdings = responseBody.getHoldings();
    assertThat(holdings).hasSize(2);

    PortfolioHoldingDto holding = holdings.getFirst();
    assertThat(holding.getSecurityIds()).containsExactlyInAnyOrder(GOOGL);
    assertThat(holding.getDisplayName()).isEqualTo("Alphabet A");
    assertThat(holding.getSecurityGroupId()).isEqualTo(2);
    assertThat(holding.getQuantity()).isEqualByComparingTo("41");
    assertThat(holding.getPurchaseValueAbsolute()).isEqualByComparingTo("0");
    assertThat(holding.getPurchaseValueRelative()).isEqualByComparingTo("0");
    assertThat(holding.getMarketValueAbsolute()).isEqualByComparingTo("5197.16"); // 41 * 126.76
    assertThat(holding.getMarketValueRelative().doubleValue()).isCloseTo(0.9789413, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);
    assertThat(holding.getReturnAbsolute()).isEqualByComparingTo("5197.16");
    assertThat(holding.getReturnRelative()).isNull();

    holding = holdings.get(1);
    assertThat(holding.getSecurityIds()).containsExactlyInAnyOrder(VW_VZ);
    assertThat(holding.getDisplayName()).isEqualTo("Volkswagen VZ");
    assertThat(holding.getSecurityGroupId()).isEqualTo(1);
    assertThat(holding.getQuantity()).isEqualByComparingTo("1");
    assertThat(holding.getPurchaseValueAbsolute()).isEqualByComparingTo("100");
    assertThat(holding.getPurchaseValueRelative()).isEqualByComparingTo("1");
    assertThat(holding.getMarketValueAbsolute()).isEqualByComparingTo("111.8");
    assertThat(holding.getMarketValueRelative().doubleValue()).isCloseTo(0.0210587, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);
    assertThat(holding.getReturnAbsolute()).isEqualByComparingTo("11.8");
    assertThat(holding.getReturnRelative()).isEqualByComparingTo("0.118");
  }

  @Test
  void getPortfolioHoldings_allPurchaseValuesZeroInSeveralPortfolios_ok() throws Exception {
    MvcResult result = getPortfolioHoldings("3,9").andExpect(status().isOk()).andReturn();
    PortfolioCompositionDto responseBody = objectMapper.readValue(result.getResponse().getContentAsString(),
        PortfolioCompositionDto.class);
    assertThat(responseBody.getCurrency()).isEqualTo("EUR");
    assertThat(responseBody.getPurchaseValueAbsolute()).isEqualByComparingTo("0");
    assertThat(responseBody.getMarketValueAbsolute()).isEqualByComparingTo("5070.4"); // 40 * 126.76
    assertThat(responseBody.getReturnAbsolute()).isEqualByComparingTo("5070.4");
    assertThat(responseBody.getReturnRelative()).isNull();

    List<PortfolioHoldingDto> holdings = responseBody.getHoldings();
    assertThat(holdings).hasSize(1);

    PortfolioHoldingDto holding = holdings.getFirst();
    assertThat(holding.getSecurityIds()).containsExactlyInAnyOrder(GOOGL);
    assertThat(holding.getDisplayName()).isEqualTo("Alphabet A");
    assertThat(holding.getSecurityGroupId()).isEqualTo(2);
    assertThat(holding.getQuantity()).isEqualByComparingTo("40");
    assertThat(holding.getPurchaseValueAbsolute()).isEqualByComparingTo("0");
    assertThat(holding.getPurchaseValueRelative()).isEqualByComparingTo("0");
    assertThat(holding.getMarketValueAbsolute()).isEqualByComparingTo("5070.4");
    assertThat(holding.getMarketValueRelative()).isEqualByComparingTo("1");
    assertThat(holding.getReturnAbsolute()).isEqualByComparingTo("5070.4");
    assertThat(holding.getReturnRelative()).isNull();
  }

  @Test
  void getPortfolioHoldings_valueZero_ok() throws Exception {
    verifyValueZero(getPortfolioHoldings("14"));
  }

  @Test
  void getPortfolioHoldings_valueZeroInSeveralPortfolios_ok() throws Exception {
    verifyValueZero(getPortfolioHoldings("3,14"));
  }

  private void verifyValueZero(ResultActions resultActions) throws Exception {
    MvcResult result = resultActions.andExpect(status().isOk()).andReturn();
    PortfolioCompositionDto responseBody = objectMapper.readValue(result.getResponse().getContentAsString(),
        PortfolioCompositionDto.class);
    assertThat(responseBody.getCurrency()).isEqualTo("EUR");
    assertThat(responseBody.getPurchaseValueAbsolute()).isEqualByComparingTo("0");
    assertThat(responseBody.getMarketValueAbsolute()).isEqualByComparingTo("0");
    assertThat(responseBody.getReturnAbsolute()).isEqualByComparingTo("0");
    assertThat(responseBody.getReturnRelative()).isEqualByComparingTo("0");

    List<PortfolioHoldingDto> holdings = responseBody.getHoldings();
    assertThat(holdings).hasSize(1);

    PortfolioHoldingDto holding = holdings.getFirst();
    assertThat(holding.getSecurityIds()).containsExactlyInAnyOrder(O);
    assertThat(holding.getDisplayName()).isEqualTo("Realty Income");
    assertThat(holding.getSecurityGroupId()).isNull();
    assertThat(holding.getQuantity()).isEqualByComparingTo("1");
    assertThat(holding.getPurchaseValueAbsolute()).isEqualByComparingTo("0");
    assertThat(holding.getPurchaseValueRelative()).isEqualByComparingTo("0");
    assertThat(holding.getMarketValueAbsolute()).isEqualByComparingTo("0");
    assertThat(holding.getMarketValueRelative()).isEqualByComparingTo("0");
    assertThat(holding.getReturnAbsolute()).isEqualByComparingTo("0");
    assertThat(holding.getReturnRelative()).isEqualByComparingTo("0");
  }

  private ResultActions getPortfolioHoldings(String portfolioIds) throws Exception {
    return mockMvc.perform(get(String.format(ENDPOINT, portfolioIds)));
  }
}
