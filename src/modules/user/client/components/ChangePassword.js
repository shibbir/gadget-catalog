import React, { useState } from "react";
import { useDispatch } from "react-redux";
import { Form, Formik } from "formik";
import { Button, Header, Message } from "semantic-ui-react";

import { changePasswordSchema } from "../user.schema";
import { changePassword } from "../user.actions";
import { TextInput } from "../../../core/client/components/FieldInputs";

export default function ChangePassword() {
    const dispatch = useDispatch();
    const [feedback, setFeedback] = useState(null);

    return (
        <div>
            <Header as="h2" size="tiny">Password</Header>
            {feedback && <Message size="small" positive={feedback.success} negative={!feedback.success} content={feedback.message}/>}

            <Formik
                initialValues={{
                    currentPassword: "",
                    newPassword: "",
                    confirmNewPassword: ""
                }}
                displayName="ChangePassword"
                validationSchema={changePasswordSchema}
                onSubmit={async (values, actions) => {
                    setFeedback(null);
                    try {
                        await dispatch(changePassword(values));
                        actions.resetForm();
                        setFeedback({ success: true, message: "Password updated." });
                    } catch(error) {
                        setFeedback({ success: false, message: typeof error.response?.data === "string" ? error.response.data : "Unable to update your password. Please try again." });
                    } finally {
                        actions.setSubmitting(false);
                    }
                }}
            >
                {formikProps => (
                    <Form onSubmit={formikProps.handleSubmit} className="ui form">
                        <TextInput attributes={{
                            type: "password",
                            name: "currentPassword",
                            label: "Current password",
                            autoComplete: "current-password"
                        }}/>
                        <TextInput attributes={{
                            type: "password",
                            name: "newPassword",
                            label: "New password",
                            autoComplete: "new-password"
                        }}/>
                        <TextInput attributes={{
                            type: "password",
                            name: "confirmNewPassword",
                            label: "Confirm new password",
                            autoComplete: "new-password"
                        }}/>
                        <div className="form-actions">
                            <Button type="reset" basic size="small" disabled={formikProps.isSubmitting} onClick={() => setFeedback(null)}>Reset</Button>
                            <Button type="submit" color="teal" size="small" loading={formikProps.isSubmitting} disabled={formikProps.isSubmitting}>Update password</Button>
                        </div>
                    </Form>
                )}
            </Formik>
        </div>
    );
}
