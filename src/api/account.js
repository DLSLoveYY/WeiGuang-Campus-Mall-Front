import request from '@/utils/request'

export const getAccountBalanceApi = () => request.get('/api/account/balance').then(res => res.data)
export const getAccountLedgerApi = () => request.get('/api/account/ledger').then(res => res.data)
