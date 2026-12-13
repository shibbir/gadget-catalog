import React, { useEffect, useState } from "react";
import axios from "axios";
import { FormattedNumber } from "react-intl";
import { Link } from "react-router";
import { Icon, Message, Segment } from "semantic-ui-react";

export default function SpendingInsights() {
    const [spending, setSpending] = useState(null);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        const controller = new AbortController();
        axios.get("/api/items/spending-insights", { signal: controller.signal }).then(response => {
            setSpending(response.data);
        }).catch(error => {
            if(!axios.isCancel(error)) setFailed(true);
        });
        return () => controller.abort();
    }, []);

    if(failed) return <Message negative size="small" content="Unable to load spending insights. Refresh to try again."/>;

    const cards = [
        { label: "Total spent", icon: "money bill alternate outline", field: "total" },
        { label: "Average item price", icon: "calculator", field: "average" },
        { label: "Most expensive item", icon: "diamond", field: "highestItem" }
    ];

    return (
        <div className="dashboard-summary">
            {cards.map(card => (
                <Segment key={card.field} className="dashboard-panel dashboard-stat">
                    <Icon name={card.icon} className="dashboard-stat-icon"/>
                    <div>
                        <div className="dashboard-stat-label">{card.label}</div>
                        {spending === null && <div className="item-muted">Loading…</div>}
                        {spending?.length === 0 && <div className="item-muted">No recorded prices yet</div>}
                        {spending?.map(total => (
                            <div className="dashboard-spending" key={total.currency}>
                                <div className="dashboard-stat-name">
                                    <FormattedNumber
                                        value={card.field === "highestItem" ? total.highestItem.price : total[card.field]}
                                        style="currency"
                                        currency={total.currency}
                                    />
                                </div>
                                {card.field === "highestItem" ? (
                                    <Link to={`/items/${total.highestItem.id}`}>{total.highestItem.name}</Link>
                                ) : <div className="item-muted">{total.pricedItems} priced {total.pricedItems === 1 ? "item" : "items"} · {total.currency}</div>}
                            </div>
                        ))}
                    </div>
                </Segment>
            ))}
        </div>
    );
}
