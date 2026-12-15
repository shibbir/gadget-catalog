import React, { useEffect } from "react";
import { Form, Formik } from "formik";
import { Button, Message } from "semantic-ui-react";
import iziToast from "izitoast/dist/js/iziToast";
import { useSelector, useDispatch } from "react-redux";
import BrandSchema from "./brand.schema";
import { createBrand, updateBrand, getBrand } from "./brand.actions";
import { TextInput } from "../../core/client/components/FieldInputs";

function BrandForm({id, onClose} = {}) {
    const dispatch = useDispatch();

    useEffect(() => {
        if(id) {
            dispatch(getBrand(id));
        }
    }, [id, dispatch]);

    const brand = useSelector(state => state.brandReducer.brand);

    return (
        <Formik
            initialValues={{
                name: id && brand?._id === id ? brand.name : ""
            }}
            displayName="BrandForm"
            enableReinitialize={true}
            validationSchema={BrandSchema}
            onSubmit={async (values, actions) => {
                actions.setStatus(null);
                try {
                    await dispatch(id ? updateBrand(values, id) : createBrand(values));
                    if(!id) actions.resetForm();
                    iziToast.success({ message: "Your changes are saved.", position: "bottomRight", timeout: 3000 });
                } catch(error) {
                    actions.setStatus(typeof error.response?.data === "string" ? error.response.data : "Unable to save the brand. Please try again.");
                }
            }}
        >
            {formikProps => (
                <Form className={"ui small form" + (formikProps.status ? " error" : "")}>
                    {formikProps.status && <Message error size="small" role="alert" content={formikProps.status}/>}
                    <TextInput attributes={{
                        type: "text",
                        name: "name",
                        label: "Name",
                        placeholder: "e.g. Canon",
                        required: true
                    }}/>
                    <div className="form-actions">
                        {onClose && <Button type="button" basic size="small" disabled={formikProps.isSubmitting} onClick={onClose}>Close</Button>}
                        <Button type="reset" basic size="small" disabled={formikProps.isSubmitting}>Reset</Button>
                        <Button type="submit" color="teal" size="small" loading={formikProps.isSubmitting} disabled={formikProps.isSubmitting}>{id ? "Save changes" : "Add brand"}</Button>
                    </div>
                </Form>
            )}
        </Formik>
    );
}

export default BrandForm;
