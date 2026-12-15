import queryString from "query-string";
import React, { useState, useEffect, useId } from "react";
import { FormattedDate, FormattedNumber } from "react-intl";
import { useSelector, useDispatch } from "react-redux";
import { Link, useLocation, useNavigate } from "react-router";
import { getItems } from "../item.actions";
import ItemForm from "./item-form.component";
import { getBrands } from "../../../brand/client/brand.actions";
import { getCategories } from "../../../category/client/category.actions";
import { Label, Form, Button, Card, Divider, Icon, Pagination, Image, Segment, Header, Modal, TransitionablePortal } from "semantic-ui-react";

export default function Items() {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const location = useLocation();
    const filterId = useId();

    const [filterModal, setFilterModal] = useState(false);
    const [itemFormVisibleState, setItemFormVisibleState] = useState(false);

    useEffect(() => {
        dispatch(getBrands());
        dispatch(getCategories());
    }, [dispatch]);

    useEffect(() => {
        dispatch(getItems(location.search));
    }, [dispatch, location.search]);

    const params = queryString.parse(location.search);

    const [brandId, setBrandId] = useState(params.brandId ? params.brandId : "");
    const [categoryId, setCategoryId] = useState(params.categoryId ? params.categoryId : "");
    const [startDate, setStartDate] = useState(params.startDate ? params.startDate : "");
    const [endDate, setEndDate] = useState(params.endDate ? params.endDate : "");

    function filter(e) {
        e.preventDefault();
        const q = {};

        if(categoryId) {
            q.categoryId = categoryId;
        }

        if(brandId) {
            q.brandId = brandId;
        }

        if(startDate && endDate) {
            q.startDate = startDate;
            q.endDate = endDate;
        }

        navigate({
            pathname: "/items",
            search: queryString.stringify(q)
        });

        setFilterModal(false);
    }

    function resetFilter() {
        setBrandId("");
        setCategoryId("");
        setStartDate("");
        setEndDate("");

        navigate("/items");
        setFilterModal(false);
    }

    function removeFilter(key) {
        const q = { ...params };
        delete q.page;
        if(key === "date") {
            delete q.startDate;
            delete q.endDate;
        } else {
            delete q[key];
        }
        navigate({ pathname: "/items", search: queryString.stringify(q) });
    }

    function openFilters() {
        setCategoryId(params.categoryId || "");
        setBrandId(params.brandId || "");
        setStartDate(params.startDate || "");
        setEndDate(params.endDate || "");
        setFilterModal(true);
    }

    let brandName = null;
    let categoryName = null;
    let dateRange = null;

    const { data, metadata } = useSelector(state => state.itemReducer.items);
    const categories = useSelector(state => state.categoryReducer.categories);
    const brands = useSelector(state => state.brandReducer.brands);

    if(params.categoryId && categories.length) {
        categoryName = categories.find(x => x._id === params.categoryId)?.name;
    }

    if(params.brandId && brands.length) {
        brandName = brands.find(x => x._id === params.brandId)?.name;
    }

    if(params.startDate && params.endDate) {
        dateRange = `${params.startDate} – ${params.endDate}`;
    }

    const categoryOptions = categories.map(option => ({ key: option._id, value: option._id, text: option.name }));

    const brandOptions = brands.map((option) => ({ key: option._id, value: option._id, text: option.name }));

    const cards = data.map(function(item) {
        const assets = item.assets || [];
        const activeImage = (assets.find(asset => asset.active) || assets[0])?.secure_url;
        const category = categories.find(category => category._id === item.categoryId);

        return (
            <Card as={Link} key={item._id} to={`/items/${item._id}`} className="collection-card">
                <div className="item-card-preview">
                    { activeImage
                        ? <Image src={activeImage} alt={item.name} loading="lazy"/>
                        : <Icon name="camera" size="big" aria-label="No photo"/>
                    }
                </div>
                <Card.Content>
                    <Header as="h2" size="tiny" title={item.name}>{item.name}</Header>
                    { category && <Card.Meta>{category.name}</Card.Meta> }
                    <div className="item-card-summary">
                        <span>{typeof item.price === "number" ?
                            <FormattedNumber value={item.price} style="currency" currency={item.currency}/> : "—"}</span>
                        <span className="item-muted">{item.purchaseDate &&
                            <FormattedDate value={item.purchaseDate} month="short" year="numeric"/>}</span>
                    </div>
                </Card.Content>
            </Card>
        );
    });

    const hasFilters = Boolean(params.categoryId || params.brandId || params.startDate || params.endDate);

    return (
        <>
            <div className="collection-header item-list-toolbar">
                <span className="item-muted">
                    {metadata.totalCount ?? 0} items{hasFilters ? " matching your filters" : " in your collection"}
                </span>
                <div className="item-toolbar-actions">
                    <Button basic size="small" icon="filter" content="Filter" onClick={openFilters}/>
                    <Button color="teal" size="small" icon="plus" content="Add item" onClick={() => setItemFormVisibleState(true)}/>
                </div>
            </div>

            <TransitionablePortal open={filterModal} transition={{ animation: "scale", duration: 400 }}>
                <Modal dimmer size="tiny" open={true} closeIcon onClose={() => setFilterModal(false)} closeOnDimmerClick={false}>
                    <Modal.Header>Filter items</Modal.Header>
                    <Modal.Content>
                        <Modal.Description>
                            <Form onSubmit={filter}>
                                <Form.Group widths="equal">
                                    <Form.Select
                                        id={`${filterId}-category`}
                                        label={{ children: "Category", id: `${filterId}-category-label` }}
                                        aria-labelledby={`${filterId}-category-label`}
                                        placeholder="Choose an option"
                                        name="categoryId"
                                        options={categoryOptions}
                                        value={categoryId}
                                        onChange={(event, data) => {setCategoryId(data.value)}}
                                    />
                                    <Form.Select
                                        id={`${filterId}-brand`}
                                        label={{ children: "Brand", id: `${filterId}-brand-label` }}
                                        aria-labelledby={`${filterId}-brand-label`}
                                        placeholder="Choose an option"
                                        name="brandId"
                                        options={brandOptions}
                                        value={brandId}
                                        onChange={(event, data) => {setBrandId(data.value)}}
                                    />
                                </Form.Group>

                                <Form.Group widths="equal">
                                    <Form.Input
                                        id={`${filterId}-start-date`}
                                        label="Start Date"
                                        type="date"
                                        placeholder="Choose a date"
                                        name="startDate"
                                        value={startDate}
                                        onChange={(event, data) => {setStartDate(data.value)}}
                                    />
                                    <Form.Input
                                        id={`${filterId}-end-date`}
                                        label="End Date"
                                        type="date"
                                        placeholder="Choose a date"
                                        name="endDate"
                                        value={endDate}
                                        onChange={(event, data) => {setEndDate(data.value)}}
                                    />
                                </Form.Group>

                                <div className="form-actions">
                                    <Button type="button" basic size="small" onClick={() => setFilterModal(false)}>Close</Button>
                                    <Button type="button" basic size="small" onClick={resetFilter}>Clear filters</Button>
                                    <Button type="submit" color="teal" size="small">Apply filters</Button>
                                </div>
                            </Form>
                        </Modal.Description>
                    </Modal.Content>
                </Modal>
            </TransitionablePortal>

            { categoryName &&
                <Label basic content={`Category: ${categoryName}`} onRemove={() => removeFilter("categoryId")}/>
            }

            { brandName &&
                <Label basic content={`Brand: ${brandName}`} onRemove={() => removeFilter("brandId")}/>
            }

            { dateRange &&
                <Label basic content={dateRange} onRemove={() => removeFilter("date")}/>
            }

            { hasFilters && <Divider hidden/> }

            { cards.length > 0 &&
                <div>
                    <Card.Group itemsPerRow={4} doubling>
                        {cards}
                    </Card.Group>

                    { metadata.pageCount > 1 &&
                        <div className="item-list-pagination">
                            <Pagination size="small" activePage={Number(params.page) || 1} totalPages={metadata.pageCount}
                                firstItem={null} lastItem={null} boundaryRange={1} siblingRange={1}
                                onPageChange={(_event, { activePage }) => navigate({
                                    pathname: "/items", search: queryString.stringify({ ...params, page: activePage })
                                })}/>
                        </div>
                    }
                </div>
            }

            { cards.length === 0 &&
                <Segment placeholder basic>
                    <Header icon>
                        <Icon name="archive"/>
                        {hasFilters ? "No items match these filters." : "Your collection starts here."}
                        <Header.Subheader>{hasFilters ? "Try a different brand, category, or date range." : "Add your first item to keep everything in one place."}</Header.Subheader>
                    </Header>
                    <Button basic onClick={hasFilters ? resetFilter : () => setItemFormVisibleState(true)}
                        content={hasFilters ? "Clear filters" : "Add item"}/>
                </Segment>
            }

            <TransitionablePortal open={itemFormVisibleState} transition={{ animation: "scale", duration: 400 }}>
                <Modal dimmer size="small" open={true} closeIcon onClose={() => setItemFormVisibleState(false)} closeOnDimmerClick={false}>
                    <Modal.Header>Add item</Modal.Header>
                    <Modal.Content scrolling>
                        <Modal.Description>
                            <ItemForm onClose={() => setItemFormVisibleState(false)}/>
                        </Modal.Description>
                    </Modal.Content>
                </Modal>
            </TransitionablePortal>
        </>
    );
}
