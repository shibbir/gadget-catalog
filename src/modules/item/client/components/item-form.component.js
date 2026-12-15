import { Form, Formik } from "formik";
import React, { useEffect } from "react";
import { format, parseISO } from "date-fns";
import { useSelector, useDispatch } from "react-redux";
import { useParams, useNavigate } from "react-router";
import { Button, Message, Form as SemanticUIForm } from "semantic-ui-react";

import { itemSchema } from "../item.schema";
import { getBrands } from "../../../brand/client/brand.actions";
import { createItem, updateItem, getItem } from "../item.actions";
import { getCategories } from "../../../category/client/category.actions";
import { TextInput, RichEditorInput, DropdownInput, FileInput } from "../../../core/client/components/FieldInputs";

export default function ItemForm({onClose} = {}) {
    const { id } = useParams();
    const navigate = useNavigate();
    const dispatch = useDispatch();

    useEffect(() => {
        dispatch(getBrands());
        dispatch(getCategories());
    }, [dispatch]);

    useEffect(() => {
        if(id) dispatch(getItem(id));
    }, [id, dispatch]);

    const storedItem = useSelector(state => state.itemReducer.item);
    const item = id && storedItem?._id === id ? storedItem : null;
    const brands = useSelector(state => state.brandReducer.brands);
    const categories = useSelector(state => state.categoryReducer.categories);

    const categoryOptions = categories.map(function(option) {
        return { key: option._id, value: option._id, text: option.name };
    });

    const brandOptions = brands.map(function(option) {
        return { key: option._id, value: option._id, text: option.name };
    });

    const currencyOptions = [
        { key: "AUD", text: "AUD", value: "AUD" },
        { key: "BDT", text: "BDT", value: "BDT" },
        { key: "BGN", text: "BGN", value: "BGN" },
        { key: "CAD", text: "CAD", value: "CAD" },
        { key: "CNY", text: "CNY", value: "CNY" },
        { key: "EUR", text: "EUR", value: "EUR" },
        { key: "GBP", text: "GBP", value: "GBP" },
        { key: "INR", text: "INR", value: "INR" },
        { key: "JPY", text: "JPY", value: "JPY" },
        { key: "NZD", text: "NZD", value: "NZD" },
        { key: "RUB", text: "RUB", value: "RUB" },
        { key: "SGD", text: "SGD", value: "SGD" },
        { key: "USD", text: "USD", value: "USD" }
    ];

    return (
        <Formik
            initialValues={{
                name: item ? item.name : "",
                description: item ? item.description : "",
                categoryId: item ? item.categoryId : "",
                brandId: item ? item.brandId : "",
                purchaseDate: item?.purchaseDate ? format(parseISO(item.purchaseDate), "y-MM-d") : "",
                price: item ? item.price : "",
                currency: item ? item.currency : "",
                payee: item ? item.payee : "",
                invoice: "",
                images: []
            }}
            displayName="ItemForm"
            enableReinitialize={true}
            validationSchema={itemSchema}
            onSubmit={async (values, actions) => {
                actions.setStatus(null);
                const formData = new FormData();
                for(const [key, value] of Object.entries(values)) {
                    if(key === "images") {
                        for(const file of value || []) formData.append(key, file);
                    } else if(value !== "" && value !== null && value !== undefined) {
                        formData.append(key, value);
                    }
                }
                try {
                    const result = await dispatch(id ? updateItem(formData, id) : createItem(formData));
                    if(id) window.location.reload();
                    else navigate(`/items/${result.action.payload.data._id}`);
                } catch(error) {
                    actions.setStatus(typeof error.response?.data === "string" ? error.response.data : "Unable to save the item. Please try again.");
                }
            }}
        >
            {formikProps => (
                <Form className={"ui form" + (formikProps.status ? " error" : "")} encType="multipart/form-data">
                    {formikProps.status && <Message error size="small" role="alert" content={formikProps.status}/>}
                    <TextInput attributes={{
                        type: "text",
                        name: "name",
                        label: "Name",
                        required: true
                    }}/>
                    <RichEditorInput attributes={{
                        value: formikProps.values.description,
                        name: "description",
                        label: "Description",
                        placeholder: "Item description goes here...",
                        setFieldValue: formikProps.setFieldValue
                    }}/>

                    <SemanticUIForm.Group widths="equal">
                        <DropdownInput attributes={{
                            value: formikProps.values.categoryId,
                            name: "categoryId",
                            placeholder: "Select category",
                            label: "Category",
                            options: categoryOptions,
                            onChange: (event, data) => {formikProps.setFieldValue(data.name, data.value)},
                            required: true
                        }}/>
                        <DropdownInput attributes={{
                            value: formikProps.values.brandId,
                            name: "brandId",
                            placeholder: "Select brand",
                            label: "Brand",
                            options: brandOptions,
                            onChange: (event, data) => {formikProps.setFieldValue(data.name, data.value)},
                            required: true
                        }}/>
                    </SemanticUIForm.Group>

                    <SemanticUIForm.Group widths="equal">
                        <TextInput attributes={{
                            type: "number",
                            name: "price",
                            label: "Price",
                            required: true
                        }}/>
                        <DropdownInput attributes={{
                            value: formikProps.values.currency,
                            name: "currency",
                            placeholder: "Select currency",
                            label: "Currency",
                            options: currencyOptions,
                            onChange: (event, data) => {formikProps.setFieldValue(data.name, data.value)},
                            required: true
                        }}/>
                    </SemanticUIForm.Group>

                    <SemanticUIForm.Group widths="equal">
                        <TextInput attributes={{
                            type: "date",
                            name: "purchaseDate",
                            label: "Purchase date",
                            required: true
                        }}/>

                        <TextInput attributes={{
                            type: "text",
                            name: "payee",
                            label: "Payee"
                        }}/>
                    </SemanticUIForm.Group>

                    <FileInput attributes={{
                        type: "file",
                        name: "images",
                        label: "Upload images",
                        multiple: true,
                        info: "You can upload a maximum of 3 images at a time. The max file size limit is 1.5 MB.",
                        onChange: event => {
                            const filesArray = Array.from(event.currentTarget.files).slice(0, 3);
                            formikProps.setFieldValue("images", filesArray);
                        }
                    }}/>

                    <FileInput attributes={{
                        type: "file",
                        name: "invoice",
                        label: "Upload invoice",
                        info: "The max file size limit is 1.5 MB.",
                        onChange: event => {formikProps.setFieldValue("invoice", event.currentTarget.files[0])}
                    }}/>

                    <div className="form-actions">
                        {onClose && <Button type="button" basic size="small" disabled={formikProps.isSubmitting} onClick={onClose}>Close</Button>}
                        <Button type="reset" basic size="small" disabled={formikProps.isSubmitting}>Reset</Button>
                        <Button type="submit" color="teal" size="small" loading={formikProps.isSubmitting} disabled={formikProps.isSubmitting}>{id ? "Save changes" : "Add item"}</Button>
                    </div>
                </Form>
            )}
        </Formik>
    );
}
