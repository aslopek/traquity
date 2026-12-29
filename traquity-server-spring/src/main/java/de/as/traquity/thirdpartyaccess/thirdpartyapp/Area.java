package de.as.traquity.thirdpartyaccess.thirdpartyapp;

import static de.as.traquity.common.authorization.Permission.CURRENCIES_READ;
import static de.as.traquity.common.authorization.Permission.DIVIDENDS_READ;
import static de.as.traquity.common.authorization.Permission.DIVIDEND_ANNOUNCEMENTS_READ;
import static de.as.traquity.common.authorization.Permission.DIVIDEND_ANNOUNCEMENTS_WRITE;
import static de.as.traquity.common.authorization.Permission.HISTORICAL_SECURITY_PRICES_READ;
import static de.as.traquity.common.authorization.Permission.HISTORICAL_SECURITY_PRICES_WRITE;
import static de.as.traquity.common.authorization.Permission.HOLDINGS_READ;
import static de.as.traquity.common.authorization.Permission.OWN_SETTINGS_READ;
import static de.as.traquity.common.authorization.Permission.OWN_SETTINGS_WRITE;
import static de.as.traquity.common.authorization.Permission.PORTFOLIOS_READ;
import static de.as.traquity.common.authorization.Permission.PORTFOLIOS_WRITE;
import static de.as.traquity.common.authorization.Permission.RETURNS_READ;
import static de.as.traquity.common.authorization.Permission.SECURITIES_READ;
import static de.as.traquity.common.authorization.Permission.SECURITIES_WRITE;
import static de.as.traquity.common.authorization.Permission.TRANSACTIONS_READ;
import static de.as.traquity.common.authorization.Permission.TRANSACTIONS_WRITE;
import static de.as.traquity.thirdpartyaccess.thirdpartyapp.Access.READ;
import static de.as.traquity.thirdpartyaccess.thirdpartyapp.Access.READ_WRITE;

import de.as.traquity.common.authorization.Permission;
import java.util.Map;
import java.util.Set;

public enum Area {

  SECURITIES(readOrReadWrite(SECURITIES_READ, SECURITIES_WRITE)),
  HISTORICAL_SECURITY_PRICES(readOrReadWrite(HISTORICAL_SECURITY_PRICES_READ, HISTORICAL_SECURITY_PRICES_WRITE)),
  DIVIDEND_ANNOUNCEMENTS(readOrReadWrite(DIVIDEND_ANNOUNCEMENTS_READ, DIVIDEND_ANNOUNCEMENTS_WRITE)),
  PORTFOLIOS(readOrReadWrite(PORTFOLIOS_READ, PORTFOLIOS_WRITE)),
  TRANSACTIONS(readOrReadWrite(TRANSACTIONS_READ, TRANSACTIONS_WRITE)),
  HOLDINGS(readOnly(HOLDINGS_READ)),
  DIVIDENDS(readOnly(DIVIDENDS_READ)),
  RETURNS(readOnly(RETURNS_READ)),
  CURRENCIES(readOnly(CURRENCIES_READ)),
  OWN_SETTINGS(readWriteOnly(OWN_SETTINGS_READ, OWN_SETTINGS_WRITE));

  private final Map<Access, Set<Permission>> permissionsByAccess;

  Area(Map<Access, Set<Permission>> permissionsByAccess) {
    this.permissionsByAccess = permissionsByAccess;
  }

  /**
   * @param access the access to check
   * @return true if and only if this {@link Area} can grant the given {@link Access}
   */
  public boolean offers(Access access) {
    return permissionsByAccess.containsKey(access);
  }

  /**
   * @param access the granted access
   * @return the permissions the access consists of, or an empty set if this {@link Area} does not offer it
   */
  public Set<Permission> getPermissions(Access access) {
    return permissionsByAccess.getOrDefault(access, Set.of());
  }

  private static Map<Access, Set<Permission>> readOrReadWrite(Permission read, Permission write) {
    return Map.of(READ, Set.of(read), READ_WRITE, Set.of(read, write));
  }

  private static Map<Access, Set<Permission>> readOnly(Permission read) {
    return Map.of(READ, Set.of(read));
  }

  private static Map<Access, Set<Permission>> readWriteOnly(Permission read, Permission write) {
    return Map.of(READ_WRITE, Set.of(read, write));
  }
}
