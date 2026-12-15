import React from "react";
import { Form, Formik } from "formik";
import { Link } from "react-router";
import { useDispatch } from "react-redux";
import { Button, Segment, Header, Image, Grid, Message } from "semantic-ui-react";

import { register } from "../user.actions";
import { registerSchema } from "../user.schema";
import IdentityProviders from "../../../core/client/components/IdentityProviders";
import { TextInput } from "../../../core/client/components/FieldInputs";

export default function Register() {
    const dispatch = useDispatch();

    return (
        <Grid columns={1} centered padded textAlign="center" verticalAlign="middle">
            <Grid.Column className="auth-panel">
                <Segment className="auth-card">
                    <Image centered size="mini" src="/images/logo.png" alt="Gadget Catalog"/>
                    <Header as="h1" size="medium" textAlign="center">
                        Create an account
                        <Header.Subheader>Keep your gadgets organized.</Header.Subheader>
                    </Header>
                    <Formik initialValues={{ name: "", email: "", password: "" }} validationSchema={registerSchema}
                        onSubmit={async (values, actions) => {
                            actions.setStatus(null);
                            try {
                                await dispatch(register(values));
                            } catch(error) {
                                actions.setStatus(typeof error.response?.data === "string" ? error.response.data : "Unable to create your account. Please try again.");
                            }
                        }}>
                        {({ isSubmitting, status }) => (
                            <Form className={"ui form" + (status ? " error" : "")}>
                                {status && <Message error size="small" role="alert" content={status}/>}
                                <TextInput attributes={{ type: "text", name: "name", label: "Name", placeholder: "Your name", autoComplete: "name" }}/>
                                <TextInput attributes={{ type: "email", name: "email", label: "Email", placeholder: "you@example.com", autoComplete: "username" }}/>
                                <TextInput attributes={{ type: "password", name: "password", label: "Password", placeholder: "At least 8 characters", autoComplete: "new-password" }}/>
                                <Button fluid type="submit" color="teal" loading={isSubmitting} disabled={isSubmitting}>Create account</Button>
                            </Form>
                        )}
                    </Formik>
                    <IdentityProviders/>
                    <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
                </Segment>
                <p className="auth-note">Protected by reCAPTCHA. Google&apos;s <a href="https://policies.google.com/privacy">Privacy Policy</a> and <a href="https://policies.google.com/terms">Terms of Service</a> apply.</p>
            </Grid.Column>
        </Grid>
    );
}
