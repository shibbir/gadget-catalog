import React, { useState, useEffect } from "react";
import DOMPurify from "dompurify";
import { useSelector, useDispatch } from "react-redux";
import { FormattedDate, FormattedNumber } from "react-intl";
import { Link, useParams, useNavigate } from "react-router";
import { Message, Icon, Divider, Grid, Image, Table, Button, Header, Breadcrumb, Modal, TransitionablePortal, Segment } from "semantic-ui-react";

import Types from "../item.types";
import ItemForm from "./item-form.component";
import { getItem, deleteItem, setAsActiveImage, deleteImage } from "../item.actions";

export default function ItemDetails() {
    const { id } = useParams();
    const navigate = useNavigate();
    const dispatch = useDispatch();

    const item = useSelector(state => state.itemReducer.item);
    const user = useSelector(state => state.userReducer.loggedInUser);

    const [itemFormVisibleState, setItemFormVisibleState] = useState(false);
    const [selectedAssetId, setSelectedAssetId] = useState(null);

    useEffect(() => {
        dispatch(getItem(id));
        setSelectedAssetId(null);
    }, [dispatch, id]);

    const onDeleteItem = id => {
        if(confirm("Are you sure? All assets associated with this item will be removed too.")) {
            dispatch(deleteItem(id)).then(function(result) {
                const { type } = result.action;

                if(type === Types.DELETE_ITEM_FULFILLED) {
                    navigate("/items");
                }
            });
        }
    };

    const onDeleteImage = (itemId, fileId) => {
        if(confirm("Are you sure you want to delete this asset?")) {
            dispatch(deleteImage(itemId, fileId));
        }
    };

    if(!item) {
        return (
            <Message icon warning>
                <Icon name="warning sign" size="large"/>
                <Message.Content>
                    <Message.Header>Warning!</Message.Header>
                    Item not found.
                </Message.Content>
            </Message>
        );
    }

    const assets = item.assets || [];
    const selectedAsset = assets.find(asset => asset._id === selectedAssetId) || assets.find(asset => asset.active) || assets[0];
    const canEdit = user && !user.isAdmin;

    return (
        <div className="item-details">
            <Breadcrumb size="small">
                <Link to="/items">
                    <Breadcrumb.Section>Items</Breadcrumb.Section>
                </Link>
                <Breadcrumb.Divider icon="right arrow"/>
                { item.category && <>
                    <Breadcrumb.Section as={Link} to={`/items?categoryId=${item.category._id}`}>{item.category.name}</Breadcrumb.Section>
                    <Breadcrumb.Divider icon="right arrow"/>
                </> }
                <Breadcrumb.Section active>{item.name}</Breadcrumb.Section>
            </Breadcrumb>

            <div className="item-detail-header">
                <Header as="h1" size="medium">{item.name}</Header>
                { canEdit && <Button.Group size="small">
                    <Button basic icon="pencil" content="Edit" onClick={() => setItemFormVisibleState(true)}/>
                    <Button color="red" icon="trash alternate outline" content="Delete" onClick={() => onDeleteItem(id)}/>
                </Button.Group> }
            </div>

            <Grid stackable columns={2}>
                <Grid.Column>
                    <div className="item-preview">
                        { selectedAsset ? <Image src={selectedAsset.secure_url} alt={item.name}/> :
                            <div><Icon name="camera" size="big"/><p>No photos yet</p></div>
                        }
                    </div>
                    { assets.length > 0 && <>
                        <div className="item-thumbnails" role="group" aria-label="Item photos">
                            {assets.map((asset, index) => (
                                <button key={asset._id} type="button" className="item-thumbnail"
                                    aria-label={`View photo ${index + 1}${asset.active ? " (cover)" : ""}`}
                                    aria-pressed={asset._id === selectedAsset._id}
                                    onClick={() => setSelectedAssetId(asset._id)}>
                                    <img src={asset.secure_url} alt=""/>
                                </button>
                            ))}
                        </div>
                        { canEdit && <Button.Group size="mini">
                            <Button basic icon="check" content={selectedAsset.active ? "Cover photo" : "Set as cover"}
                                disabled={selectedAsset.active}
                                onClick={() => dispatch(setAsActiveImage(item._id, selectedAsset._id))}/>
                            <Button color="red" icon="trash alternate outline" content="Remove"
                                onClick={() => onDeleteImage(item._id, selectedAsset._id)}/>
                        </Button.Group> }
                    </> }
                </Grid.Column>

                <Grid.Column>
                    <Segment className="item-details-panel">
                        { typeof item.price === "number" && <div className="item-price">
                            <FormattedNumber value={item.price} style="currency" currency={item.currency}/>
                        </div> }

                        <Table basic="very" compact unstackable className="item-facts">
                            <Table.Body>
                                <Table.Row>
                                    <Table.Cell>Category</Table.Cell>
                                    <Table.Cell>{item.category ? <Link to={`/items?categoryId=${item.category._id}`}>{item.category.name}</Link> : "—"}</Table.Cell>
                                </Table.Row>
                                <Table.Row>
                                    <Table.Cell>Brand</Table.Cell>
                                    <Table.Cell>{item.brand ? <Link to={`/items?brandId=${item.brand._id}`}>{item.brand.name}</Link> : "—"}</Table.Cell>
                                </Table.Row>
                                <Table.Row>
                                    <Table.Cell>Purchased</Table.Cell>
                                    <Table.Cell>{item.purchaseDate ? <FormattedDate value={item.purchaseDate} day="2-digit" month="short" year="numeric"/> : "—"}</Table.Cell>
                                </Table.Row>
                                { item.payee && <Table.Row>
                                    <Table.Cell>Purchased from</Table.Cell>
                                    <Table.Cell>{item.payee}</Table.Cell>
                                </Table.Row> }
                            </Table.Body>
                        </Table>

                        { item.invoice && <Button as="a" basic size="small" icon="file alternate outline" content="Invoice"
                            href={item.invoice.secure_url} target="_blank" rel="noopener noreferrer"/> }

                        <Divider/>
                        <Header as="h2" size="tiny">Specifications</Header>
                        { item.description ?
                            <div className="item-specifications" dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(item.description, { USE_PROFILES: { html: true } }) }}/>
                            : <p className="item-muted">No specifications added.</p>
                        }
                    </Segment>
                </Grid.Column>
            </Grid>

            <TransitionablePortal open={itemFormVisibleState} transition={{ animation: "scale", duration: 400 }}>
                <Modal dimmer size="small" open={true} closeIcon onClose={() => setItemFormVisibleState(false)} closeOnDimmerClick={false}>
                    <Modal.Header>Edit item</Modal.Header>
                    <Modal.Content scrolling>
                        <Modal.Description>
                            <ItemForm onClose={() => setItemFormVisibleState(false)}/>
                        </Modal.Description>
                    </Modal.Content>
                </Modal>
            </TransitionablePortal>
        </div>
    );
}
