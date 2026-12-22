package de.as.traquity.portfolio.dividend;

import de.as.traquity.common.error.BadRequestException;
import de.as.traquity.common.error.NotFoundException;
import de.as.traquity.portfolio.dividend.api.model.DividendsDto;
import java.util.Set;

public interface DividendService {

  DividendsDto getDividends(Set<Long> portfolioIds, boolean includeSpecialDividends)
      throws BadRequestException, NotFoundException;
}
