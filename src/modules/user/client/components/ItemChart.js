import Highcharts from "highcharts";
import React, { useState, useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { Select, Icon, Segment, Header } from "semantic-ui-react";

import { fetchItemsByYearRange } from "../../../item/client/item.actions";
import chartTheme from "../../../core/client/chartTheme";

export default function ItemChart() {
    const options = [
        { key: "2021-2030", value: "2021-2030", text: "2021-2030" },
        { key: "2011-2020", value: "2011-2020", text: "2011-2020" },
        { key: "2001-2010", value: "2001-2010", text: "2001-2010" }
    ];

    const [yearRange, setYearRange] = useState(options[0].value);

    const dispatch = useDispatch();

    useEffect(() => {
        const [startYear, endYear] = yearRange.split("-");
        dispatch(fetchItemsByYearRange(startYear, endYear));
    }, [dispatch, yearRange]);

    const itemsPerYear = useSelector(state => state.itemReducer.itemsPerYear);
    const hasItems = itemsPerYear && Object.keys(itemsPerYear).length > 0;

    useEffect(() => {
        if(!itemsPerYear || !Object.keys(itemsPerYear).length) return;
        const years = [];
        const items = [];

        for (const property in itemsPerYear) {
            years.push(property.toString());
            items.push(itemsPerYear[property]);
        }

        if(items.length && years.length) {
            const chart = Highcharts.chart("item-chart", {
                chart: {
                    type: "column",
                    height: 300,
                    backgroundColor: "transparent",
                    style: { fontFamily: "inherit" }
                },
                title: {
                    text: null
                },
                xAxis: {
                    ...chartTheme.xAxis,
                    categories: years,
                    crosshair: true,
                    tickLength: 0
                },
                yAxis: {
                    ...chartTheme.yAxis,
                    min: 0,
                    title: {
                        text: null
                    },
                    allowDecimals: false
                },
                tooltip: {
                    ...chartTheme.tooltip,
                    headerFormat: '<b>{point.key}</b><br/>',
                    pointFormat: '{point.y} items'
                },
                plotOptions: {
                    column: {
                        pointPadding: 0.2,
                        borderWidth: 0,
                        borderRadius: 3,
                        maxPointWidth: 40
                    }
                },
                series: [{
                    name: "Items",
                    color: "var(--accent)",
                    data: items
                }],
                credits: {
                    enabled: false
                },
                legend: {
                    enabled: false
                },
                accessibility: {
                    enabled: false
                }
            });
            return () => chart.destroy();
        }
    }, [itemsPerYear, yearRange]);

    return (
        <>
            <div className="dashboard-chart-toolbar">
                <span className="item-muted">Purchase year</span>
                <Select
                    compact
                    aria-label="Purchase year range"
                    onChange={(event, data) => setYearRange(data.value)}
                    options={options}
                    value={yearRange}
                />
            </div>

            <div id="item-chart" hidden={!hasItems}></div>

            { !hasItems &&
                <Segment placeholder basic>
                    <Header icon>
                        <Icon name="chart bar outline"/>
                        No purchases in this range.
                        <Header.Subheader>Choose another year range to see your items.</Header.Subheader>
                    </Header>
                </Segment>
            }
        </>
    );
}
