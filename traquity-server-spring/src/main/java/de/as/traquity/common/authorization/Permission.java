package de.as.traquity.common.authorization;

import org.springframework.security.core.GrantedAuthority;

public enum Permission implements GrantedAuthority {
  CURRENCIES_READ,
  DIVIDEND_ANNOUNCEMENTS_READ,
  DIVIDEND_ANNOUNCEMENTS_WRITE,
  DIVIDENDS_READ,
  HISTORICAL_SECURITY_PRICES_READ,
  HISTORICAL_SECURITY_PRICES_WRITE,
  HOLDINGS_READ,
  OWN_SETTINGS_READ,
  OWN_SETTINGS_WRITE,
  PORTFOLIOS_READ,
  PORTFOLIOS_WRITE,
  RETURNS_READ,
  SECURITIES_READ,
  SECURITIES_WRITE,
  TRANSACTIONS_READ,
  TRANSACTIONS_WRITE,
  TRAQUITY_ADMIN;

  @Override
  public String getAuthority() {
    return name();
  }
}
