import React from 'react';
import { ResponsiveContainer, RadarChart as RechartsRadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Tooltip } from 'recharts';
import { GlassCard } from '../ui/GlassCard';

interface DataPoint {
    subject: string;
    A: number;
    fullMark: number;
}

interface RadarChartProps {
    data: DataPoint[];
    title?: string;
}

const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
        return (
            <div className="panel px-3 py-2 rounded-lg">
                <p className="text-fg font-medium text-sm">{payload[0].payload.subject}</p>
                <p className="text-brand-3 font-semibold text-sm">Score: {payload[0].value}</p>
            </div>
        );
    }
    return null;
};

export const RadarChart: React.FC<RadarChartProps> = ({ data, title = "Skill Proficiency" }) => {
    return (
        <GlassCard className="h-[400px] flex flex-col">
            <h3 className="section-title mb-4">{title}</h3>
            <div className="flex-1 w-full relative">
                <ResponsiveContainer width="100%" height="100%">
                    <RechartsRadarChart cx="50%" cy="50%" outerRadius="70%" data={data}>
                        <PolarGrid stroke="#232936" />
                        <PolarAngleAxis dataKey="subject" tick={{ fill: '#6B7280', fontSize: 12 }} />
                        <PolarRadiusAxis angle={30} domain={[0, 150]} tick={false} axisLine={false} />
                        <Tooltip content={<CustomTooltip />} />
                        <Radar
                            name="Student"
                            dataKey="A"
                            stroke="#E5A93C"
                            strokeWidth={2}
                            fill="#E5A93C"
                            fillOpacity={0.25}
                            isAnimationActive={true}
                            animationBegin={200}
                            animationDuration={1500}
                        />
                    </RechartsRadarChart>
                </ResponsiveContainer>
            </div>
        </GlassCard>
    );
};
