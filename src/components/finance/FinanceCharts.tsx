'use client'

import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    Cell,
    PieChart,
    Pie,
    Legend
} from 'recharts'

interface ChartProps {
    overviewData: { month: string; income: number; expense: number }[]
    categoryData: { name: string; value: number }[]
}

const COLORS = ['#0d9488', '#f59e0b', '#ef4444', '#3b82f6', '#8b5cf6', '#ec4899']

function formatCurrency(value: unknown) {
    const rawValue = Array.isArray(value) ? value[0] : value
    const numericValue = Number(rawValue ?? 0)
    return `R$ ${numericValue.toLocaleString('pt-BR')}`
}

export function FinanceCharts({ overviewData, categoryData }: ChartProps) {
    return (
        <div className="grid gap-6 md:grid-cols-2">
            {/* Overview Chart */}
            <div className="rounded-2xl border border-surface-200 bg-white p-6 shadow-sm">
                <h3 className="mb-6 font-bold text-surface-900">Fluxo de Caixa (Últimos 6 meses)</h3>
                <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={overviewData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                            <XAxis
                                dataKey="month"
                                axisLine={false}
                                tickLine={false}
                                tick={{ fill: '#6B7280', fontSize: 12 }}
                                dy={10}
                            />
                            <YAxis
                                axisLine={false}
                                tickLine={false}
                                tick={{ fill: '#6B7280', fontSize: 12 }}
                                tickFormatter={(value) => `R$${value / 1000}k`}
                            />
                            <Tooltip
                                cursor={{ fill: '#F3F4F6' }}
                                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                formatter={(value) => [formatCurrency(value), '']}
                            />
                            <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px' }} />
                            <Bar
                                name="Receitas"
                                dataKey="income"
                                fill="#0d9488"
                                radius={[4, 4, 0, 0]}
                                barSize={32}
                            />
                            <Bar
                                name="Despesas"
                                dataKey="expense"
                                fill="#ef4444"
                                radius={[4, 4, 0, 0]}
                                barSize={32}
                            />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Category Chart */}
            <div className="rounded-2xl border border-surface-200 bg-white p-6 shadow-sm">
                <h3 className="mb-6 font-bold text-surface-900">Despesas por Categoria (Mês Atual)</h3>
                <div className="h-[300px] w-full">
                    {categoryData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={categoryData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={100}
                                    paddingAngle={5}
                                    dataKey="value"
                                >
                                    {categoryData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip
                                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                    formatter={(value) => [formatCurrency(value), 'Valor']}
                                />
                                <Legend
                                    layout="vertical"
                                    verticalAlign="middle"
                                    align="right"
                                    iconType="circle"
                                />
                            </PieChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="flex h-full items-center justify-center text-sm text-surface-400">
                            Sem dados de despesas neste mês.
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
