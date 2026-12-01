///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// PAYMENTS TABLE (simulated purchases, newest first)
DigiProxyAdmin.table({
    rowClass: 'three-mobile-inner-lines',
    emptyText: 'No payments match your search.',
    records: () => DigiProxyDemo.store.load().payments.sort((a, b) => b.date - a.date),
    columns: [
        { key: 'id', className: 'column-one', label: 'ID', value: (payment) => payment.id },
        { key: 'coinbase', className: 'column-two', label: 'Reference', value: (payment) => payment.reference },
        { key: 'email', className: 'column-three', label: 'Email', value: (payment) => payment.email },
        { key: 'date', className: 'column-four', label: 'Date', value: (payment) => DigiProxyDemo.formatDate(payment.date) },
        { key: 'amount', className: 'column-five', label: 'Amount', value: (payment) => `$${DigiProxyDemo.formatMoney(payment.amountCents)}` },
        { key: 'traffic', className: 'column-six', label: 'Traffic', value: (payment) => `${payment.gb} GB` },
    ],
    mobileLines: [['email'], ['coinbase', 'date', 'traffic', 'amount']],
});
