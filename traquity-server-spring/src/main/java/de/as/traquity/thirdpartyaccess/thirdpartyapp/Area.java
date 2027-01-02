package de.as.traquity.thirdpartyaccess.thirdpartyapp;

import static de.as.traquity.thirdpartyaccess.thirdpartyapp.Access.READ;
import static de.as.traquity.thirdpartyaccess.thirdpartyapp.Access.READ_WRITE;

import java.util.Set;

public enum Area {

  SECURITIES(READ, READ_WRITE),
  HISTORICAL_SECURITY_PRICES(READ, READ_WRITE),
  DIVIDEND_ANNOUNCEMENTS(READ, READ_WRITE),
  PORTFOLIOS(READ, READ_WRITE),
  TRANSACTIONS(READ, READ_WRITE),
  HOLDINGS(READ),
  DIVIDENDS(READ),
  RETURNS(READ),
  CURRENCIES(READ),
  OWN_SETTINGS(READ_WRITE);

  private final Set<Access> grantableAccess;

  Area(Access... grantableAccess) {
    this.grantableAccess = Set.of(grantableAccess);
  }

  /**
   * @param access the access to check
   * @return true if and only if this {@link Area} can grant the given {@link Access}
   */
  public boolean offers(Access access) {
    return grantableAccess.contains(access);
  }
}
