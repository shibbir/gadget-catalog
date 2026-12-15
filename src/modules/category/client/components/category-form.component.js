import { Form, Formik } from "formik";
import React, { useEffect } from "react";
import iziToast from "izitoast/dist/js/iziToast";
import { Button, Message } from "semantic-ui-react";
import { useSelector, useDispatch } from "react-redux";

import CategorySchema from "../category.schema";
import { createCategory, updateCategory, getCategory } from "../category.actions";
import { TextInput } from "../../../core/client/components/FieldInputs";

export default function CategoryForm({id, onClose} = {}) {
    const dispatch = useDispatch();

    useEffect(() => {
        if(id) {
            dispatch(getCategory(id));
        }
    }, [id, dispatch]);

    const category = useSelector(state => state.categoryReducer.category);

    return (
        <Formik
            initialValues={{
                name: id && category?._id === id ? category.name : ""
            }}
            displayName="CategoryForm"
            enableReinitialize={true}
            validationSchema={CategorySchema}
            onSubmit={async (values, actions) => {
                actions.setStatus(null);
                try {
                    await dispatch(id ? updateCategory(values, id) : createCategory(values));
                    if(!id) actions.resetForm();
                    iziToast.success({ message: "Your changes are saved.", position: "bottomRight", timeout: 3000 });
                } catch(error) {
                    actions.setStatus(typeof error.response?.data === "string" ? error.response.data : "Unable to save the category. Please try again.");
                }
            }}
        >
            {formikProps => (
                <Form className={"ui form" + (formikProps.status ? " error" : "")}>
                    {formikProps.status && <Message error size="small" role="alert" content={formikProps.status}/>}
                    <TextInput attributes={{
                        type: "text",
                        name: "name",
                        label: "Name",
                        placeholder: "e.g. Cameras",
                        required: true
                    }}/>
                    <div className="form-actions">
                        {onClose && <Button type="button" basic size="small" disabled={formikProps.isSubmitting} onClick={onClose}>Close</Button>}
                        <Button type="reset" basic size="small" disabled={formikProps.isSubmitting}>Reset</Button>
                        <Button type="submit" color="teal" size="small" loading={formikProps.isSubmitting} disabled={formikProps.isSubmitting}>{id ? "Save changes" : "Add category"}</Button>
                    </div>
                </Form>
            )}
        </Formik>
    );
}
