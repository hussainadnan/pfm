'use client'

import {
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { compactKrw } from '@/lib/format'

export const CHART_COLORS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)']

const tooltipStyle = {
  background: 'var(--popover)',
  border: '1px solid var(--border)',
  borderRadius: 12,
  color: 'var(--popover-foreground)',
  fontSize: 12,
}

export function DonutChart({ data, format = compactKrw }: { data: { label: string; value: number }[]; format?: (n: number) => string }) {
  const filtered = data.filter((d) => d.value > 0)
  if (filtered.length === 0) {
    return <p className="py-8 text-center text-sm text-muted-foreground">Add assets to see your allocation.</p>
  }
  return (
    <div className="h-52 w-full">
      <ResponsiveContainer>
        <PieChart>
          <Pie data={filtered} dataKey="value" nameKey="label" innerRadius="62%" outerRadius="92%" paddingAngle={2} stroke="none">
            {filtered.map((d) => (
              <Cell key={d.label} fill={CHART_COLORS[data.findIndex((x) => x.label === d.label) % CHART_COLORS.length]} />
            ))}
          </Pie>
          <Tooltip contentStyle={tooltipStyle} formatter={(v) => format(Number(v))} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  )
}

export function MultiLineChart({
  data,
  series,
  xKey = 'year',
  xFormat = (v: number) => `Y${v}`,
  yFormat = compactKrw,
  height = 220,
}: {
  data: Record<string, number>[]
  series: { key: string; label: string; color: string; dashed?: boolean }[]
  xKey?: string
  xFormat?: (v: number) => string
  yFormat?: (n: number) => string
  height?: number
}) {
  return (
    <div className="w-full" style={{ height }}>
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="var(--border)" vertical={false} />
          <XAxis
            dataKey={xKey}
            tickFormatter={xFormat}
            stroke="var(--muted-foreground)"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            interval="preserveStartEnd"
          />
          <YAxis
            tickFormatter={yFormat}
            stroke="var(--muted-foreground)"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            width={64}
          />
          <Tooltip
            contentStyle={tooltipStyle}
            labelFormatter={(v) => xFormat(Number(v))}
            formatter={(v) => yFormat(Number(v))}
          />
          {series.length > 1 && <Legend wrapperStyle={{ fontSize: 12 }} iconType="plainline" />}
          {series.map((s) => (
            <Line
              key={s.key}
              type="monotone"
              dataKey={s.key}
              name={s.label}
              stroke={s.color}
              strokeWidth={2.25}
              strokeDasharray={s.dashed ? '5 4' : undefined}
              dot={false}
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

export function HistoryChart({ data }: { data: { date: string; net: number }[] }) {
  if (data.length < 2) return <p className="py-6 text-center text-sm text-muted-foreground">Your net worth history will appear here as daily snapshots are collected.</p>
  return <div className="h-56 w-full"><ResponsiveContainer><LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
    <CartesianGrid stroke="var(--border)" vertical={false} />
    <XAxis dataKey="date" tickFormatter={v => String(v).slice(5)} stroke="var(--muted-foreground)" fontSize={10} tickLine={false} axisLine={false} interval="preserveStartEnd" />
    <YAxis tickFormatter={v => compactKrw(Number(v))} stroke="var(--muted-foreground)" fontSize={10} tickLine={false} axisLine={false} width={62} />
    <Tooltip contentStyle={tooltipStyle} labelFormatter={v => String(v)} formatter={v => compactKrw(Number(v))} />
    <Line type="monotone" dataKey="net" name="Net worth" stroke="var(--chart-1)" strokeWidth={2.5} dot={false} isAnimationActive={false} />
  </LineChart></ResponsiveContainer></div>
}
