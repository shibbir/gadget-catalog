import React, { useState } from "react";
import { useDispatch } from "react-redux";
import { Link, useLocation } from "react-router";
import { Form, Formik } from "formik";
import { Button, Segment, Header, Image, Message, Grid } from "semantic-ui-react";

import { resetPassword } from "../user.actions";
import { resetPasswordSchema } from "../user.schema";
import { TextInput } from "../../../core/client/components/FieldInputs";

export default function ResetPassword() {
    const [isPasswordReset, setPasswordResetStatus] = useState(false);
    const dispatch = useDispatch();
    const location = useLocation();

    return (
        <Grid columns={1} centered padded textAlign="center" verticalAlign="middle">
            <Grid.Column className="auth-panel">
                <Segment className="auth-card">
                    <Image centered size="mini" src="/images/logo.png" alt="Gadget Catalog"/>
                    <Header as="h1" size="medium" textAlign="center">
                        Reset your password
                        <Header.Subheader>Choose a new password for your account.</Header.Subheader>
                    </Header>
                    {isPasswordReset ? <>
                        <Message positive content="Your password has been updated."/>
                        <Button as={Link} to="/login" color="teal" fluid>Back to sign in</Button>
                    </> : <Formik initialValues={{ newPassword: "", confirmNewPassword: "" }} validationSchema={resetPasswordSchema}
                        onSubmit={async (values, actions) => {
                            actions.setStatus(null);
                            try {
                                await dispatch(resetPassword(values, location.search));
                                setPasswordResetStatus(true);
                            } catch(error) {
                                actions.setStatus(typeof error.response?.data === "string" ? error.response.data : "Unable to reset your password. Please try again.");
                            }
                        }}>
                        {({ isSubmitting, status }) => (
                            <Form className={"ui form" + (status ? " error" : "")}>
                                {status && <Message error size="small" role="alert" content={status}/>}
                                <TextInput attributes={{ type: "password", name: "newPassword", label: "New password", autoComplete: "new-password" }}/>
                                <TextInput attributes={{ type: "password", name: "confirmNewPassword", label: "Confirm password", autoComplete: "new-password" }}/>
                                <Button fluid type="submit" color="teal" loading={isSubmitting} disabled={isSubmitting}>Reset password</Button>
                                <p className="auth-switch"><Link to="/login">Back to sign in</Link></p>
                            </Form>
                        )}
                    </Formik>}
                </Segment>
            </Grid.Column>
        </Grid>
    );
}
