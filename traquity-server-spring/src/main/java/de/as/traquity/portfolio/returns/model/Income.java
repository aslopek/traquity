package de.as.traquity.portfolio.returns.model;

import de.as.traquity.portfolio.transaction.ChronologicalTransactionComparator;
import de.as.traquity.portfolio.transaction.Transaction;
import java.math.BigDecimal;
import java.math.MathContext;
import java.util.LinkedList;
import java.util.List;
import lombok.Getter;
import lombok.Setter;

/**
 * Note: this class has a natural ordering that is inconsistent with equals.
 */
@Getter
public class Income implements Comparable<Income> {

  private final List<Long> securityIds;
  private final List<Transaction> transactions;

  @Setter
  private BigDecimal valueAbsoluteGross;

  @Setter
  private BigDecimal valueAbsoluteNet;

  public Income() {
    securityIds = new LinkedList<>();
    transactions = new LinkedList<>();
    valueAbsoluteGross = BigDecimal.ZERO;
    valueAbsoluteNet = BigDecimal.ZERO;
  }

  public void add(Income other, MathContext mathContext) {
    transactions.addAll(other.transactions);
    transactions.sort(new ChronologicalTransactionComparator());
    valueAbsoluteGross = valueAbsoluteGross.add(other.valueAbsoluteGross, mathContext);
    valueAbsoluteNet = valueAbsoluteNet.add(other.valueAbsoluteNet, mathContext);
  }

  @Override
  public int compareTo(Income other) {
    if (other == null) {
      throw new IllegalArgumentException();
    }
    int compareResult = valueAbsoluteGross.compareTo(other.valueAbsoluteGross);
    if (compareResult == 0) {
      compareResult = valueAbsoluteNet.compareTo(other.valueAbsoluteNet);
    }
    return compareResult;
  }
}
