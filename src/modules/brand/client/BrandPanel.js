import React, { useEffect, useState } from "react";
import { Link } from "react-router";
import { useDispatch, useSelector } from "react-redux";
import { Button, Header, Icon, Message, Modal, Search, Segment, TransitionablePortal } from "semantic-ui-react";

import { getBrands } from "./brand.actions";
import BrandForm from "./brand-form.component";

export default function BrandPanel() {
    const dispatch = useDispatch();
    const brands = useSelector(state => state.brandReducer.brands);
    const loggedInUser = useSelector(state => state.userReducer.loggedInUser);
    const [query, setQuery] = useState("");
    const [brandId, setBrandId] = useState(undefined);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        let active = true;
        dispatch(getBrands()).catch(() => {
            if(active) setFailed(true);
        }).finally(() => {
            if(active) setLoading(false);
        });
        return () => { active = false; };
    }, [dispatch]);

    const filteredBrands = brands.filter(brand => brand.name.toLowerCase().includes(query.trim().toLowerCase()))
        .sort((a, b) => a.name.localeCompare(b.name));
    const suggestions = query.trim() ? filteredBrands.slice(0, 6).map(brand => ({
        key: brand._id,
        title: brand.name,
        description: `${brand.items?.length || 0} items`
    })) : [];

    const brandLabel = filteredBrands.length === 1 ? "brand" : "brands";
    const countSuffix = query.trim() ? " found" : " available";
    const countMessage = loading ? "Loading brands…" : `${filteredBrands.length} ${brandLabel}${countSuffix}`;

    return (
        <Segment className="dashboard-panel directory-panel">
            <div className="directory-panel-heading">
                <Header as="h2" size="small">
                    <Icon name="tags" color="teal"/>
                    <Header.Content>
                        Brands
                        <Header.Subheader>{brands.length} brands in your collection</Header.Subheader>
                    </Header.Content>
                </Header>
                <Button
                    color="teal"
                    size="small"
                    icon="plus"
                    content="Add brand"
                    onClick={() => setBrandId(null)}
                />
            </div>
            <Search
                className="directory-search"
                fluid
                loading={loading}
                input={{ "aria-label": "Search brands", placeholder: "Search brands…" }}
                value={query}
                results={suggestions}
                showNoResults={Boolean(query.trim()) && !loading}
                onSearchChange={(event, data) => setQuery(data.value)}
                onResultSelect={(event, data) => setQuery(data.result.title)}
            />
            {failed && <Message negative size="small" content="Unable to load brands. Refresh to try again."/>}
            <div className="directory-list-count" aria-live="polite">
                {countMessage}
            </div>
            <div className="directory-panel-list" role="region" aria-label="Brands" tabIndex={0}>
                <ul>
                    {filteredBrands.map(brand => {
                        const itemCount = brand.items?.length || 0;
                        return (
                            <li key={brand._id} className="directory-panel-row">
                                <Link className="directory-panel-link" to={`/items?brandId=${encodeURIComponent(brand._id)}`}>
                                    <span className="directory-initial" aria-hidden="true">{brand.name.trim().charAt(0).toUpperCase()}</span>
                                    <span className="directory-panel-name">{brand.name}</span>
                                    <span className="directory-item-count">{itemCount} {itemCount === 1 ? "item" : "items"}</span>
                                </Link>
                                {loggedInUser?._id === brand.createdBy ? (
                                    <Button
                                        basic
                                        size="mini"
                                        icon="pencil"
                                        aria-label={`Edit ${brand.name}`}
                                        onClick={() => setBrandId(brand._id)}
                                    />
                                ) : <Icon name="lock" className="item-muted" title="Shared brand · read only"/>}
                            </li>
                        );
                    })}
                </ul>
                {!loading && !failed && !filteredBrands.length && (
                    <div className="directory-panel-empty">
                        <Icon name="tags" size="big"/>
                        <p>{query.trim() ? "No matching brands. Try another name." : "Add your first brand to organize your collection."}</p>
                    </div>
                )}
            </div>
            <TransitionablePortal
                open={brandId !== undefined}
                transition={{ animation: "scale", duration: 400 }}
            >
                <Modal
                    size="tiny"
                    open={true}
                    closeIcon
                    onClose={() => setBrandId(undefined)}
                    closeOnDimmerClick={false}
                >
                    <Modal.Header>{brandId ? "Edit brand" : "Add brand"}</Modal.Header>
                    <Modal.Content><BrandForm id={brandId} onClose={() => setBrandId(undefined)}/></Modal.Content>
                </Modal>
            </TransitionablePortal>
        </Segment>
    );
}
