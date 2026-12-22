package de.as.traquity.portfolio.returns.mapper;

import de.as.traquity.common.config.MapStructConfig;
import de.as.traquity.portfolio.returns.api.model.PerformanceDto;
import de.as.traquity.portfolio.returns.api.model.TransactionReferenceDto;
import de.as.traquity.portfolio.returns.model.Performance;
import de.as.traquity.portfolio.transaction.Transaction;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(config = MapStructConfig.class)
public interface PerformanceMapper {


  PerformanceDto toPerformanceDto(Performance performance);

  @Mapping(target = "transactionId", source = "id")
  TransactionReferenceDto toTransactionReferenceDto(Transaction transaction);
}
