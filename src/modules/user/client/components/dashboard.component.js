import React from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router";
import { Button, Grid, Header, Icon, Segment } from "semantic-ui-react";

import ItemChart from "./ItemChart";
import CategoryChart from "./CategoryChart";
import BrandPanel from "../../../brand/client/BrandPanel";
import CategoryPanel from "../../../category/client/components/CategoryPanel";
import SpendingInsights from "./SpendingInsights";

export default function Dashboard() {
    const categories = useSelector(state => state.categoryReducer.categories);
    const brands = useSelector(state => state.brandReducer.brands);
    const largestBrand = brands.reduce((largest, brand) => (
        (brand.items?.length || 0) > (largest?.items?.length || 0) ? brand : largest
    ), null);
    const itemCount = categories.reduce((total, category) => total + (category.items?.length || 0), 0);
    const largestCategory = categories.reduce((largest, category) => (
        (category.items?.length || 0) > (largest?.items?.length || 0) ? category : largest
    ), null);

    return (
        <div id="dashboard">
            <div className="collection-header">
                <Header as="h1" size="medium">
                    Dashboard
                    <Header.Subheader>A closer look at your gadget collection.</Header.Subheader>
                </Header>
                <Button as={Link} to="/items" basic size="small">
                    View items
                    <Icon name="arrow right" className="right"/>
                </Button>
            </div>

            <div className="dashboard-summary">
                <Segment as={Link} to="/items" className="dashboard-panel dashboard-stat dashboard-stat-link">
                    <Icon name="cube" className="dashboard-stat-icon"/>
                    <div>
                        <div className="dashboard-stat-label">Total items</div>
                        <div className="dashboard-stat-value">{itemCount.toLocaleString()}</div>
                    </div>
                </Segment>
                <Segment
                    as={largestBrand ? Link : "div"}
                    to={largestBrand ? `/items?brandId=${encodeURIComponent(largestBrand._id)}` : undefined}
                    className={`dashboard-panel dashboard-stat${largestBrand ? " dashboard-stat-link" : ""}`}
                >
                    <Icon name="tags" className="dashboard-stat-icon"/>
                    <div>
                        <div className="dashboard-stat-label">Most collected brand</div>
                        <div className="dashboard-stat-name">
                            {largestBrand?.name || "No items yet"}
                        </div>
                        {largestBrand && <div className="item-muted">{largestBrand.items.length} {largestBrand.items.length === 1 ? "item" : "items"}</div>}
                    </div>
                </Segment>
                <Segment
                    as={largestCategory ? Link : "div"}
                    to={largestCategory ? `/items?categoryId=${encodeURIComponent(largestCategory._id)}` : undefined}
                    className={`dashboard-panel dashboard-stat${largestCategory ? " dashboard-stat-link" : ""}`}
                >
                    <Icon name="chart pie" className="dashboard-stat-icon"/>
                    <div>
                        <div className="dashboard-stat-label">Largest category</div>
                        <div className="dashboard-stat-name">{largestCategory?.name || "No items yet"}</div>
                        {largestCategory && <div className="item-muted">{largestCategory.items.length} {largestCategory.items.length === 1 ? "item" : "items"}</div>}
                    </div>
                </Segment>
            </div>

            <SpendingInsights/>

            <Grid>
                <Grid.Column width={16}>
                    <Segment className="dashboard-panel">
                        <Header as="h2" size="small" className="dashboard-panel-heading">
                            <Icon name="chart pie"/>
                            <Header.Content>
                                By category
                                <Header.Subheader>How your collection is distributed</Header.Subheader>
                            </Header.Content>
                        </Header>
                        <CategoryChart/>
                    </Segment>
                </Grid.Column>
                <Grid.Column width={16}>
                    <Segment className="dashboard-panel">
                        <Header as="h2" size="small" className="dashboard-panel-heading">
                            <Icon name="chart bar outline"/>
                            <Header.Content>
                                Purchases by year
                                <Header.Subheader>See how your collection has grown</Header.Subheader>
                            </Header.Content>
                        </Header>
                        <ItemChart/>
                    </Segment>
                </Grid.Column>
                <Grid.Column mobile={16} tablet={8} computer={8}>
                    <BrandPanel/>
                </Grid.Column>
                <Grid.Column mobile={16} tablet={8} computer={8}>
                    <CategoryPanel/>
                </Grid.Column>
            </Grid>
        </div>
    );
}
