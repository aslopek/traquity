import {TransactionRead, TransactionUpdate} from '../../gen/api/portfolio-transaction';

export type TransactionUpdateValues = {
  quantity: number
  grossValue: number
  tax: number | undefined
  fee: number | undefined
};

export function toTransactionUpdate(transaction: TransactionRead, values: TransactionUpdateValues): TransactionUpdate {
  const quantities: Pick<TransactionUpdate, 'quantityOriginal' | 'quantitySplitAdjusted'> =
    transaction.quantitySplitAdjusted == null
      ? {
        quantityOriginal: values.quantity
      } : {
        quantityOriginal: transaction.quantityOriginal / transaction.quantitySplitAdjusted * values.quantity,
        quantitySplitAdjusted: values.quantity
      };
  return {
    ...transaction,
    ...quantities,
    grossValue: values.grossValue,
    tax: values.tax === 0 ? undefined : values.tax,
    fee: values.fee === 0 ? undefined : values.fee
  };
}
