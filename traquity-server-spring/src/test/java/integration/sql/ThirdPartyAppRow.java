package integration.sql;

import de.as.traquity.thirdpartyaccess.thirdpartyapp.ThirdPartyAppPermission;
import java.util.List;

public record ThirdPartyAppRow(String name, byte[] publicKey, long version, List<ThirdPartyAppPermission> permissions) {}
