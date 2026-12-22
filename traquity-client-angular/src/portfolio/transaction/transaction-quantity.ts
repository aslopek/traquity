export const quantityPattern: RegExp = /^(\d*[1-9]\d*([.,]\d+)?|\d+[.,]\d*[1-9]\d*)$/;

export function isValidQuantity(quantity: number | undefined): quantity is number {
  return quantity !== undefined && quantity > 0;
}
