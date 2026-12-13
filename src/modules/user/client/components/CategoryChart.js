import Highcharts from "highcharts";
import { Link } from "react-router";
import React, { useEffect, useRef } from "react";
import { useSelector } from "react-redux";
import { Icon, Segment, Header, Button } from "semantic-ui-react";

export default function CategoryChart() {
    const chartRef = useRef(null);
    const containerRef = useRef(null);

    useEffect(() => () => {
        chartRef.current?.destroy();
        chartRef.current = null;
    }, []);

    const categories = useSelector(state => state.categoryReducer.categories);
    const hasItems = categories.some(category => category.items?.length);

    useEffect(() => {
        const data = categories.filter(category => category.items?.length)
            .map(category => ({ name: category.name, y: category.items.length }));
        if(chartRef.current) {
            chartRef.current.series[0].setData(data, true, false);
            return;
        }
        if(data.length) {
            chartRef.current = Highcharts.chart(containerRef.current, {
                chart: {
                    backgroundColor: "transparent",
                    style: { fontFamily: "inherit" },
                    height: 480,
                    spacing: [24, 24, 24, 24],
                    plotBackgroundColor: null,
                    plotBorderWidth: null,
                    plotShadow: false
                },
                title: {
                    text: null
                },
                tooltip: {
                    pointFormat: '{series.name}: <b>{point.percentage:.1f}%</b>'
                },
                plotOptions: {
                    pie: {
                        allowPointSelect: true,
                        cursor: "pointer",
                        dataLabels: {
                            enabled: true
                        },
                        showInLegend: true
                    }
                },
                series: [{
                    type: "pie",
                    name: "Categories",
                    colorByPoint: true,
                    data
                }],
                credits: {
                    enabled: false
                },
                accessibility: {
                    enabled: false
                }
            });
        }
    }, [categories]);

    return (
        <>
            <div id="category-chart" ref={containerRef} hidden={!hasItems}></div>

            { !hasItems &&
                <Segment placeholder basic>
                    <Header icon>
                        <Icon name="chart pie"/>
                        No items to summarize yet.
                        <Header.Subheader>Add an item to see your category breakdown.</Header.Subheader>
                    </Header>
                    <Button as={Link} to="/items" basic size="small" content="View items"/>
                </Segment>
            }
        </>
    );
}
