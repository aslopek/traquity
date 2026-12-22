package de.as.traquity.portfolio.returns.mapper;

import de.as.traquity.common.config.MapStructConfig;
import de.as.traquity.portfolio.returns.api.model.IncomeDto;
import de.as.traquity.portfolio.returns.api.model.TransactionReferenceDto;
import de.as.traquity.portfolio.returns.model.Income;
import de.as.traquity.portfolio.transaction.Transaction;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(config = MapStructConfig.class)
public interface IncomeMapper {


  IncomeDto toIncomeDto(Income income);

  @Mapping(target = "transactionId", source = "id")
  TransactionReferenceDto toTransactionReferenceDto(Transaction transaction);
}
