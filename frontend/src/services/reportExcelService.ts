import ExcelJS from 'exceljs'

import type {
    BalanceSheetAccount,
    BalanceSheetReportResponse,
    IncomeStatementAccount,
    IncomeStatementReportResponse,
    JournalReportResponse,
    LedgerReportResponse,
    TrialBalanceReportResponse,
} from './reportService'

type ExcelValue = string | number | Date | null

interface ExcelColumn {
    header: string
    width: number
    currency?: boolean
    date?: boolean
}

interface ExcelSection {
    name: string
    columns: ExcelColumn[]
    rows: ExcelValue[][]
    totals?: ExcelValue[][]
}

/* =========================================================
   CONFIGURACIÓN GENERAL
========================================================= */

const COLORS = {
    primary: 'FF0F172A',
    secondary: 'FF1E3A8A',
    accent: 'FF2563EB',
    white: 'FFFFFFFF',
    light: 'FFF1F5F9',
    border: 'FFE2E8F0',
    text: 'FF334155',
    success: 'FF047857',
}

const CURRENCY_FORMAT =
    '"$"#,##0.00;[Red]-"$"#,##0.00'

const DATE_FORMAT = 'dd/mm/yyyy'

/* =========================================================
   FUNCIONES AUXILIARES
========================================================= */

function numberValue(
    value?: number | null,
): number {
    return Number(value ?? 0)
}

function formatDate(
    value?: string | null,
): string {
    if (!value) {
        return '-'
    }

    const date = new Date(
        `${value}T00:00:00`,
    )

    if (Number.isNaN(date.getTime())) {
        return value
    }

    return new Intl.DateTimeFormat(
        'es-EC',
        {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
        },
    ).format(date)
}

function excelDate(
    value?: string | null,
): Date | string {
    if (!value) {
        return '-'
    }

    const date = new Date(
        `${value}T00:00:00Z`,
    )

    return Number.isNaN(date.getTime())
        ? value
        : date
}

function safeFileName(
    value: string,
): string {
    return value
        .normalize('NFD')
        .replace(
            /[\u0300-\u036f]/g,
            '',
        )
        .replace(
            /[^a-zA-Z0-9._-]/g,
            '-',
        )
        .replace(
            /-+/g,
            '-',
        )
}

function createWorkbook() {
    const workbook =
        new ExcelJS.Workbook()

    workbook.creator = 'ContaCore'
    workbook.lastModifiedBy = 'ContaCore'
    workbook.created = new Date()
    workbook.modified = new Date()

    return workbook
}

/* =========================================================
   DISEÑO PROFESIONAL DE HOJAS
========================================================= */

function createWorksheet(
    workbook: ExcelJS.Workbook,
    title: string,
    entityName: string,
    period: string,
    section: ExcelSection,
) {
    const worksheet =
        workbook.addWorksheet(
            section.name,
            {
                properties: {
                    defaultRowHeight: 22,
                },

                views: [
                    {
                        state: 'frozen',
                        ySplit: 6,
                        showGridLines: false,
                    },
                ],
            },
        )

    worksheet.columns =
        section.columns.map(
            (column) => ({
                width: column.width,
            }),
        )

    const columnCount =
        section.columns.length

    /* TÍTULO PRINCIPAL */

    worksheet.mergeCells(
        1,
        1,
        1,
        columnCount,
    )

    const brandCell =
        worksheet.getCell('A1')

    brandCell.value = 'ContaCore'

    brandCell.font = {
        name: 'Calibri',
        size: 20,
        bold: true,
        color: {
            argb: COLORS.white,
        },
    }

    brandCell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: {
            argb: COLORS.primary,
        },
    }

    brandCell.alignment = {
        vertical: 'middle',
        horizontal: 'left',
        indent: 1,
    }

    worksheet.getRow(1).height = 38

    /* NOMBRE DEL REPORTE */

    worksheet.mergeCells(
        2,
        1,
        2,
        columnCount,
    )

    const titleCell =
        worksheet.getCell('A2')

    titleCell.value = title

    titleCell.font = {
        name: 'Calibri',
        size: 15,
        bold: true,
        color: {
            argb: COLORS.white,
        },
    }

    titleCell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: {
            argb: COLORS.secondary,
        },
    }

    titleCell.alignment = {
        vertical: 'middle',
        indent: 1,
    }

    worksheet.getRow(2).height = 30

    /* ENTIDAD CONTABLE */

    worksheet.mergeCells(
        3,
        1,
        3,
        columnCount,
    )

    worksheet.getCell('A3').value =
        `Entidad: ${entityName || 'Entidad contable'}`

    worksheet.getCell('A3').font = {
        bold: true,
        color: {
            argb: COLORS.text,
        },
    }

    /* PERÍODO */

    worksheet.mergeCells(
        4,
        1,
        4,
        columnCount,
    )

    worksheet.getCell('A4').value =
        period

    worksheet.getCell('A4').font = {
        italic: true,
        color: {
            argb: COLORS.text,
        },
    }

    worksheet.getRow(5).height = 10

    /* ENCABEZADOS */

    const headerRow =
        worksheet.getRow(6)

    headerRow.values =
        section.columns.map(
            (column) => column.header,
        )

    headerRow.height = 30

    headerRow.eachCell((cell) => {
        cell.font = {
            name: 'Calibri',
            bold: true,
            color: {
                argb: COLORS.white,
            },
        }

        cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: {
                argb: COLORS.accent,
            },
        }

        cell.alignment = {
            vertical: 'middle',
            horizontal: 'center',
            wrapText: true,
        }
    })

    /* REGISTROS */

    section.rows.forEach(
        (values, index) => {
            const row =
                worksheet.addRow(values)

            row.height = 24

            row.eachCell(
                {
                    includeEmpty: true,
                },
                (cell, columnNumber) => {
                    cell.font = {
                        name: 'Calibri',
                        size: 11,
                        color: {
                            argb: COLORS.text,
                        },
                    }

                    cell.fill = {
                        type: 'pattern',
                        pattern: 'solid',
                        fgColor: {
                            argb:
                                index % 2 === 0
                                    ? COLORS.white
                                    : COLORS.light,
                        },
                    }

                    cell.border = {
                        bottom: {
                            style: 'thin',
                            color: {
                                argb: COLORS.border,
                            },
                        },
                    }

                    cell.alignment = {
                        vertical: 'middle',
                        horizontal: 'left',
                    }

                    const column =
                        section.columns[
                        columnNumber - 1
                            ]

                    if (column?.currency) {
                        cell.numFmt =
                            CURRENCY_FORMAT

                        cell.alignment = {
                            vertical: 'middle',
                            horizontal: 'right',
                        }
                    }

                    if (column?.date) {
                        cell.numFmt =
                            DATE_FORMAT
                    }
                },
            )
        },
    )

    /* FILTROS */

    if (section.rows.length > 0) {
        worksheet.autoFilter = {
            from: {
                row: 6,
                column: 1,
            },

            to: {
                row:
                    6 +
                    section.rows.length,
                column: columnCount,
            },
        }
    }

    /* TOTALES */

    if (
        section.totals &&
        section.totals.length > 0
    ) {
        worksheet.addRow([])

        section.totals.forEach(
            (values) => {
                const totalRow =
                    worksheet.addRow(values)

                totalRow.height = 28

                totalRow.eachCell(
                    {
                        includeEmpty: true,
                    },
                    (cell, columnNumber) => {
                        cell.font = {
                            name: 'Calibri',
                            bold: true,
                            color: {
                                argb: COLORS.success,
                            },
                        }

                        cell.fill = {
                            type: 'pattern',
                            pattern: 'solid',
                            fgColor: {
                                argb: 'FFECFDF5',
                            },
                        }

                        cell.border = {
                            top: {
                                style: 'thin',
                                color: {
                                    argb: 'FFA7F3D0',
                                },
                            },
                        }

                        cell.alignment = {
                            vertical: 'middle',
                        }

                        if (
                            section.columns[
                            columnNumber - 1
                                ]?.currency
                        ) {
                            cell.numFmt =
                                CURRENCY_FORMAT

                            cell.alignment = {
                                vertical: 'middle',
                                horizontal: 'right',
                            }
                        }
                    },
                )
            },
        )
    }

    /* PIE DEL REPORTE */

    worksheet.addRow([])

    const footerRow =
        worksheet.addRow([
            `Generado por ContaCore - ${new Date().toLocaleString('es-EC')}`,
        ])

    worksheet.mergeCells(
        footerRow.number,
        1,
        footerRow.number,
        columnCount,
    )

    footerRow.getCell(1).font = {
        italic: true,
        size: 10,
        color: {
            argb: 'FF64748B',
        },
    }

    /* CONFIGURACIÓN DE IMPRESIÓN */

    worksheet.pageSetup = {
        paperSize: 9,
        orientation: 'landscape',
        fitToPage: true,
        fitToWidth: 1,
        fitToHeight: 0,
        printTitlesRow: '1:6',
    }

    return worksheet
}

/* =========================================================
   DESCARGAR ARCHIVO EXCEL
========================================================= */

async function downloadWorkbook(
    workbook: ExcelJS.Workbook,
    fileName: string,
) {
    const buffer =
        await workbook.xlsx.writeBuffer()

    const bytes =
        new Uint8Array(buffer)

    const blob = new Blob(
        [bytes],
        {
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        },
    )

    const url =
        URL.createObjectURL(blob)

    const link =
        document.createElement('a')

    link.href = url

    link.download =
        safeFileName(fileName)

    document.body.appendChild(link)

    link.click()

    link.remove()

    window.setTimeout(() => {
        URL.revokeObjectURL(url)
    }, 1000)
}

/* =========================================================
   LIBRO DIARIO
========================================================= */

export async function exportJournalReportExcel(
    report: JournalReportResponse,
) {
    const workbook =
        createWorkbook()

    const rows =
        report.entries.flatMap(
            (entry) =>
                entry.lines.map(
                    (line): ExcelValue[] => [
                        excelDate(
                            entry.entryDate,
                        ),

                        entry.reference ?? '-',

                        entry.description,

                        line.accountCode,

                        line.accountName,

                        line.description ?? '-',

                        numberValue(
                            line.debit,
                        ),

                        numberValue(
                            line.credit,
                        ),
                    ],
                ),
        )

    createWorksheet(
        workbook,

        'LIBRO DIARIO',

        report.accountingEntityName,

        `Período: ${formatDate(report.from)} al ${formatDate(report.to)}`,

        {
            name: 'Libro Diario',

            columns: [
                {
                    header: 'Fecha',
                    width: 16,
                    date: true,
                },
                {
                    header: 'Referencia',
                    width: 20,
                },
                {
                    header: 'Asiento',
                    width: 38,
                },
                {
                    header: 'Código',
                    width: 18,
                },
                {
                    header: 'Cuenta',
                    width: 35,
                },
                {
                    header: 'Detalle',
                    width: 40,
                },
                {
                    header: 'Debe',
                    width: 19,
                    currency: true,
                },
                {
                    header: 'Haber',
                    width: 19,
                    currency: true,
                },
            ],

            rows,

            totals: [
                [
                    'TOTALES',
                    '',
                    '',
                    '',
                    '',
                    '',
                    numberValue(
                        report.totalDebit,
                    ),
                    numberValue(
                        report.totalCredit,
                    ),
                ],
            ],
        },
    )

    await downloadWorkbook(
        workbook,

        `ContaCore-Libro-Diario-${report.from}-${report.to}.xlsx`,
    )
}

/* =========================================================
   LIBRO MAYOR
========================================================= */

export async function exportLedgerReportExcel(
    report: LedgerReportResponse,
) {
    const workbook =
        createWorkbook()

    createWorksheet(
        workbook,

        'LIBRO MAYOR',

        report.accountingEntityName,

        `${report.accountCode} - ${report.accountName} | ${formatDate(report.from)} al ${formatDate(report.to)}`,

        {
            name: 'Libro Mayor',

            columns: [
                {
                    header: 'Fecha',
                    width: 16,
                    date: true,
                },
                {
                    header: 'Referencia',
                    width: 22,
                },
                {
                    header: 'Descripción',
                    width: 50,
                },
                {
                    header: 'Debe',
                    width: 20,
                    currency: true,
                },
                {
                    header: 'Haber',
                    width: 20,
                    currency: true,
                },
                {
                    header: 'Saldo',
                    width: 20,
                    currency: true,
                },
            ],

            rows:
                report.movements.map(
                    (movement) => [
                        excelDate(
                            movement.entryDate,
                        ),

                        movement.reference ??
                        '-',

                        movement.description,

                        numberValue(
                            movement.debit,
                        ),

                        numberValue(
                            movement.credit,
                        ),

                        numberValue(
                            movement.balance,
                        ),
                    ],
                ),

            totals: [
                [
                    'Saldo inicial',
                    '',
                    '',
                    '',
                    '',
                    numberValue(
                        report.openingBalance,
                    ),
                ],
                [
                    'TOTALES',
                    '',
                    '',
                    numberValue(
                        report.totalDebit,
                    ),
                    numberValue(
                        report.totalCredit,
                    ),
                    numberValue(
                        report.closingBalance,
                    ),
                ],
            ],
        },
    )

    await downloadWorkbook(
        workbook,

        `ContaCore-Libro-Mayor-${report.accountCode}-${report.from}-${report.to}.xlsx`,
    )
}

/* =========================================================
   BALANZA DE COMPROBACIÓN
========================================================= */

export async function exportTrialBalanceExcel(
    report: TrialBalanceReportResponse,
) {
    const workbook =
        createWorkbook()

    createWorksheet(
        workbook,

        'BALANZA DE COMPROBACIÓN',

        report.accountingEntityName,

        `Período: ${formatDate(report.from)} al ${formatDate(report.to)}`,

        {
            name: 'Balanza',

            columns: [
                {
                    header: 'Código',
                    width: 18,
                },
                {
                    header: 'Cuenta',
                    width: 40,
                },
                {
                    header: 'Tipo',
                    width: 20,
                },
                {
                    header: 'Debe',
                    width: 20,
                    currency: true,
                },
                {
                    header: 'Haber',
                    width: 20,
                    currency: true,
                },
                {
                    header: 'Saldo deudor',
                    width: 22,
                    currency: true,
                },
                {
                    header: 'Saldo acreedor',
                    width: 22,
                    currency: true,
                },
            ],

            rows:
                report.accounts.map(
                    (account) => [
                        account.accountCode,

                        account.accountName,

                        account.type,

                        numberValue(
                            account.totalDebit,
                        ),

                        numberValue(
                            account.totalCredit,
                        ),

                        numberValue(
                            account.debitBalance,
                        ),

                        numberValue(
                            account.creditBalance,
                        ),
                    ],
                ),

            totals: [
                [
                    'TOTALES',
                    '',
                    '',
                    numberValue(
                        report.totalDebit,
                    ),
                    numberValue(
                        report.totalCredit,
                    ),
                    numberValue(
                        report.totalDebitBalance,
                    ),
                    numberValue(
                        report.totalCreditBalance,
                    ),
                ],

                [
                    'Estado',
                    report.balanced
                        ? 'BALANCEADA'
                        : 'NO BALANCEADA',
                    '',
                    '',
                    '',
                    '',
                    '',
                ],
            ],
        },
    )

    await downloadWorkbook(
        workbook,

        `ContaCore-Balanza-Comprobacion-${report.from}-${report.to}.xlsx`,
    )
}

/* =========================================================
   ESTADO DE RESULTADOS - AUXILIARES
========================================================= */

function incomeStatementAmount(
    account: IncomeStatementAccount,
): number {
    if (account.balance != null) {
        return Number(account.balance)
    }

    if (account.amount != null) {
        return Number(account.amount)
    }

    if (account.total != null) {
        return Number(account.total)
    }

    const debit =
        numberValue(
            account.totalDebit,
        )

    const credit =
        numberValue(
            account.totalCredit,
        )

    return account.type === 'INCOME'
        ? credit - debit
        : debit - credit
}

/* =========================================================
   ESTADO DE RESULTADOS
========================================================= */

export async function exportIncomeStatementExcel(
    report: IncomeStatementReportResponse,
) {
    const workbook =
        createWorkbook()

    const incomes =
        report.incomeAccounts ??
        report.incomes ??
        report.accounts?.filter(
            (account) =>
                account.type === 'INCOME',
        ) ??
        []

    const expenses =
        report.expenseAccounts ??
        report.expenses ??
        report.accounts?.filter(
            (account) =>
                account.type === 'EXPENSE',
        ) ??
        []

    const totalIncome =
        report.totalIncome ??
        report.totalIncomes ??
        incomes.reduce(
            (total, account) =>
                total +
                incomeStatementAmount(
                    account,
                ),
            0,
        )

    const totalExpenses =
        report.totalExpenses ??
        report.totalExpense ??
        expenses.reduce(
            (total, account) =>
                total +
                incomeStatementAmount(
                    account,
                ),
            0,
        )

    const result =
        report.netIncome ??
        report.netResult ??
        report.result ??
        totalIncome - totalExpenses

    const period =
        `Período: ${formatDate(report.from)} al ${formatDate(report.to)}`

    /* HOJA PRINCIPAL */

    createWorksheet(
        workbook,

        'ESTADO DE RESULTADOS',

        report.accountingEntityName,

        period,

        {
            name: 'Resumen',

            columns: [
                {
                    header: 'Concepto',
                    width: 45,
                },
                {
                    header: 'Valor',
                    width: 25,
                    currency: true,
                },
            ],

            rows: [
                [
                    'Total ingresos',
                    numberValue(totalIncome),
                ],
                [
                    'Total gastos',
                    numberValue(totalExpenses),
                ],
            ],

            totals: [
                [
                    result >= 0
                        ? 'UTILIDAD DEL PERÍODO'
                        : 'PÉRDIDA DEL PERÍODO',

                    numberValue(result),
                ],
            ],
        },
    )

    /* HOJA DE INGRESOS */

    createWorksheet(
        workbook,

        'DETALLE DE INGRESOS',

        report.accountingEntityName,

        period,

        {
            name: 'Ingresos',

            columns: [
                {
                    header: 'Código',
                    width: 20,
                },
                {
                    header: 'Cuenta',
                    width: 45,
                },
                {
                    header: 'Valor',
                    width: 24,
                    currency: true,
                },
            ],

            rows:
                incomes.map(
                    (account) => [
                        account.accountCode,

                        account.accountName,

                        incomeStatementAmount(
                            account,
                        ),
                    ],
                ),

            totals: [
                [
                    'TOTAL',
                    '',
                    numberValue(totalIncome),
                ],
            ],
        },
    )

    /* HOJA DE GASTOS */

    createWorksheet(
        workbook,

        'DETALLE DE GASTOS',

        report.accountingEntityName,

        period,

        {
            name: 'Gastos',

            columns: [
                {
                    header: 'Código',
                    width: 20,
                },
                {
                    header: 'Cuenta',
                    width: 45,
                },
                {
                    header: 'Valor',
                    width: 24,
                    currency: true,
                },
            ],

            rows:
                expenses.map(
                    (account) => [
                        account.accountCode,

                        account.accountName,

                        incomeStatementAmount(
                            account,
                        ),
                    ],
                ),

            totals: [
                [
                    'TOTAL',
                    '',
                    numberValue(totalExpenses),
                ],
            ],
        },
    )

    await downloadWorkbook(
        workbook,

        `ContaCore-Estado-Resultados-${report.from}-${report.to}.xlsx`,
    )
}

/* =========================================================
   BALANCE GENERAL - AUXILIARES
========================================================= */

function balanceSheetAmount(
    account: BalanceSheetAccount,
): number {
    if (account.balance != null) {
        return Number(account.balance)
    }

    if (account.amount != null) {
        return Number(account.amount)
    }

    if (account.total != null) {
        return Number(account.total)
    }

    const debit =
        numberValue(
            account.totalDebit,
        )

    const credit =
        numberValue(
            account.totalCredit,
        )

    return account.type === 'ASSET'
        ? debit - credit
        : credit - debit
}

/* =========================================================
   BALANCE GENERAL
========================================================= */

export async function exportBalanceSheetExcel(
    report: BalanceSheetReportResponse,
) {
    const workbook =
        createWorkbook()

    const assets =
        report.assetAccounts ??
        report.assets ??
        report.accounts?.filter(
            (account) =>
                account.type === 'ASSET',
        ) ??
        []

    const liabilities =
        report.liabilityAccounts ??
        report.liabilities ??
        report.accounts?.filter(
            (account) =>
                account.type === 'LIABILITY',
        ) ??
        []

    const equity =
        report.equityAccounts ??
        report.equity ??
        report.accounts?.filter(
            (account) =>
                account.type === 'EQUITY',
        ) ??
        []

    const totalAssets =
        report.totalAssets ??
        assets.reduce(
            (total, account) =>
                total +
                balanceSheetAmount(account),
            0,
        )

    const totalLiabilities =
        report.totalLiabilities ??
        liabilities.reduce(
            (total, account) =>
                total +
                balanceSheetAmount(account),
            0,
        )

    const totalEquity =
        report.totalEquity ??
        equity.reduce(
            (total, account) =>
                total +
                balanceSheetAmount(account),
            0,
        )

    const liabilitiesAndEquity =
        report.totalLiabilitiesAndEquity ??
        totalLiabilities + totalEquity

    const balanced =
        report.balanced ??
        Math.abs(
            totalAssets -
            liabilitiesAndEquity,
        ) < 0.01

    const period =
        `Fecha de corte: ${formatDate(report.asOf)}`

    /* RESUMEN PRINCIPAL */

    createWorksheet(
        workbook,

        'BALANCE GENERAL',

        report.accountingEntityName,

        period,

        {
            name: 'Resumen',

            columns: [
                {
                    header: 'Concepto',
                    width: 45,
                },
                {
                    header: 'Valor',
                    width: 25,
                    currency: true,
                },
            ],

            rows: [
                [
                    'Total activos',
                    numberValue(totalAssets),
                ],
                [
                    'Total pasivos',
                    numberValue(totalLiabilities),
                ],
                [
                    'Total patrimonio',
                    numberValue(totalEquity),
                ],
                [
                    'Pasivos + Patrimonio',
                    numberValue(
                        liabilitiesAndEquity,
                    ),
                ],
            ],

            totals: [
                [
                    'Diferencia',
                    numberValue(
                        totalAssets -
                        liabilitiesAndEquity,
                    ),
                ],
                [
                    balanced
                        ? 'BALANCEADO'
                        : 'NO BALANCEADO',
                    '',
                ],
            ],
        },
    )

    /* HOJAS DE DETALLE */

    const sections = [
        {
            name: 'Activos',
            accounts: assets,
            total: totalAssets,
        },
        {
            name: 'Pasivos',
            accounts: liabilities,
            total: totalLiabilities,
        },
        {
            name: 'Patrimonio',
            accounts: equity,
            total: totalEquity,
        },
    ]

    sections.forEach(
        (section) => {
            createWorksheet(
                workbook,

                section.name.toUpperCase(),

                report.accountingEntityName,

                period,

                {
                    name: section.name,

                    columns: [
                        {
                            header: 'Código',
                            width: 20,
                        },
                        {
                            header: 'Cuenta',
                            width: 45,
                        },
                        {
                            header: 'Valor',
                            width: 24,
                            currency: true,
                        },
                    ],

                    rows:
                        section.accounts.map(
                            (account) => [
                                account.accountCode,

                                account.accountName,

                                balanceSheetAmount(
                                    account,
                                ),
                            ],
                        ),

                    totals: [
                        [
                            'TOTAL',
                            '',
                            numberValue(
                                section.total,
                            ),
                        ],
                    ],
                },
            )
        },
    )

    await downloadWorkbook(
        workbook,

        `ContaCore-Balance-General-${report.asOf}.xlsx`,
    )
}