package integration;

import java.math.BigDecimal;
import java.util.Comparator;
import lombok.experimental.UtilityClass;
import org.assertj.core.data.Offset;

@UtilityClass
public class Accuracy {

  public static final Offset<BigDecimal> ACCURACY_ONE_THOUSANDTH = Offset.strictOffset(new BigDecimal("0.001"));
  public static final Offset<BigDecimal> ACCURACY_ONE_MILLIONTH = Offset.strictOffset(new BigDecimal("0.000001"));

  public static Comparator<BigDecimal> closeTo(Offset<BigDecimal> offset) {
    return (actual, expected) -> {
      int distance = actual.subtract(expected).abs().compareTo(offset.value);
      return distance < 0 || (distance == 0 && !offset.strict) ? 0 : actual.compareTo(expected);
    };
  }
}
