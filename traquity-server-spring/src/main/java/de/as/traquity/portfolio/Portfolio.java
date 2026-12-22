package de.as.traquity.portfolio;

import lombok.Data;

@Data
public class Portfolio {

  private Long id;
  private Long version;
  private String name;
  private String currency;
}
