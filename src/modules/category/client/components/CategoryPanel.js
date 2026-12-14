import React, { useEffect, useState } from "react";
import { Link } from "react-router";
import { useDispatch, useSelector } from "react-redux";
import { Button, Header, Icon, Message, Modal, Search, Segment } from "semantic-ui-react";

import { getCategories } from "../category.actions";
import CategoryForm from "./category-form.component";

export default function CategoryPanel() {
    const dispatch = useDispatch();
    const categories = useSelector(state => state.categoryReducer.categories);
    const loggedInUser = useSelector(state => state.userReducer.loggedInUser);
    const [query, setQuery] = useState("");
    const [categoryId, setCategoryId] = useState(undefined);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        let active = true;
        dispatch(getCategories()).catch(() => {
            if(active) setFailed(true);
        }).finally(() => {
            if(active) setLoading(false);
        });
        return () => { active = false; };
    }, [dispatch]);

    const filteredCategories = categories.filter(category => category.name.toLowerCase().includes(query.trim().toLowerCase()))
        .sort((a, b) => a.name.localeCompare(b.name));
    const suggestions = query.trim() ? filteredCategories.slice(0, 6).map(category => ({
        key: category._id,
        title: category.name,
        description: `${category.items?.length || 0} items`
    })) : [];

    const categoryLabel = filteredCategories.length === 1 ? "category" : "categories";
    const countSuffix = query.trim() ? " found" : " available";
    const countMessage = loading ? "Loading categories…" : `${filteredCategories.length} ${categoryLabel}${countSuffix}`;

    return (
        <Segment className="dashboard-panel directory-panel">
            <div className="directory-panel-heading">
                <Header as="h2" size="small">
                    <Icon name="folder open outline" color="teal"/>
                    <Header.Content>
                        Categories
                        <Header.Subheader>{categories.length} categories in your collection</Header.Subheader>
                    </Header.Content>
                </Header>
                {loggedInUser?.isAdmin && <Button
                    color="teal"
                    size="small"
                    icon="plus"
                    content="Add category"
                    onClick={() => setCategoryId(null)}
                />}
            </div>
            <Search
                className="directory-search"
                fluid
                loading={loading}
                input={{ "aria-label": "Search categories", placeholder: "Search categories…" }}
                value={query}
                results={suggestions}
                showNoResults={Boolean(query.trim()) && !loading}
                onSearchChange={(event, data) => setQuery(data.value)}
                onResultSelect={(event, data) => setQuery(data.result.title)}
            />
            {failed && <Message negative size="small" content="Unable to load categories. Refresh to try again."/>}
            <div className="directory-list-count" aria-live="polite">
                {countMessage}
            </div>
            <div className="directory-panel-list" role="region" aria-label="Categories" tabIndex={0}>
                <ul>
                    {filteredCategories.map(category => {
                        const itemCount = category.items?.length || 0;
                        return (
                            <li key={category._id} className="directory-panel-row">
                                <Link className="directory-panel-link" to={`/items?categoryId=${encodeURIComponent(category._id)}`}>
                                    <span className="directory-initial" aria-hidden="true">{category.name.trim().charAt(0).toUpperCase()}</span>
                                    <span className="directory-panel-name">{category.name}</span>
                                    <span className="directory-item-count">{itemCount} {itemCount === 1 ? "item" : "items"}</span>
                                </Link>
                                {loggedInUser?.isAdmin ? (
                                    <Button
                                        basic
                                        size="mini"
                                        icon="pencil"
                                        aria-label={`Edit ${category.name}`}
                                        onClick={() => setCategoryId(category._id)}
                                    />
                                ) : <Icon name="lock" className="item-muted" title="Shared category · read only"/>}
                            </li>
                        );
                    })}
                </ul>
                {!loading && !failed && !filteredCategories.length && (
                    <div className="directory-panel-empty">
                        <Icon name="folder open outline" size="big"/>
                        <p>{query.trim() ? "No matching categories. Try another name." : "Add your first category to organize your collection."}</p>
                    </div>
                )}
            </div>
            <Modal
                size="tiny"
                open={categoryId !== undefined}
                closeIcon
                onClose={() => setCategoryId(undefined)}
                closeOnDimmerClick={false}
            >
                <Modal.Header>{categoryId ? "Edit category" : "Add category"}</Modal.Header>
                <Modal.Content><CategoryForm id={categoryId} onClose={() => setCategoryId(undefined)}/></Modal.Content>
            </Modal>
        </Segment>
    );
}
