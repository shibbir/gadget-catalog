import axios from "axios";
import { Link } from "react-router";
import { Form, Formik } from "formik";
import React, { useState } from "react";
import { useDispatch } from "react-redux";
import { Button, Segment, Header, Image, Modal, Message, Grid } from "semantic-ui-react";

import { login } from "../user.actions";
import { executeRecaptcha } from "../../../core/client/recaptcha";
import { loginSchema, forgotPasswordSchema } from "../user.schema";
import { TextInput } from "../../../core/client/components/FieldInputs";
import IdentityProviders from "../../../core/client/components/IdentityProviders";

export default function Login() {
    const dispatch = useDispatch();
    const [resetOpen, setResetOpen] = useState(false);
    const [emailSent, setEmailSent] = useState(false);

    return (
        <Grid columns={1} centered padded textAlign="center" verticalAlign="middle">
            <Grid.Column className="auth-panel">
                <Segment className="auth-card">
                    <Image centered size="mini" src="/images/logo.png" alt="Gadget Catalog"/>
                    <Header as="h1" size="medium" textAlign="center">
                        Welcome back
                        <Header.Subheader>Sign in to your gadget collection.</Header.Subheader>
                    </Header>

                    <Formik
                        initialValues={{ email: "", password: "" }}
                        validationSchema={loginSchema}
                        onSubmit={async (values, actions) => {
                            actions.setStatus(null);

                            try {
                                await dispatch(login({
                                    username: values.email,
                                    password: values.password,
                                    grant_type: "password",
                                    recaptcha_token: await executeRecaptcha("Login")
                                }));
                            } catch(error) {
                                actions.setStatus(
                                    typeof error.response?.data === "string"
                                        ? error.response.data
                                        : "Unable to sign in. Please try again."
                                );
                            }
                        }}
                    >
                        {({ isSubmitting, status }) => (
                            <Form className={"ui form" + (status ? " error" : "")}>
                                {status && (
                                    <Message error size="small" role="alert" content={status}/>
                                )}

                                <TextInput attributes={{
                                    name: "email",
                                    type: "email",
                                    label: "Email",
                                    placeholder: "you@example.com",
                                    autoComplete: "username"
                                }}/>
                                <TextInput attributes={{
                                    name: "password",
                                    type: "password",
                                    label: "Password",
                                    autoComplete: "current-password"
                                }}/>

                                <div className="auth-form-link">
                                    <a
                                        href="#forgot-password"
                                        aria-haspopup="dialog"
                                        onClick={event => {
                                            event.preventDefault();
                                            setEmailSent(false);
                                            setResetOpen(true);
                                        }}
                                    >
                                        Forgot password?
                                    </a>
                                </div>

                                <Button
                                    fluid
                                    type="submit"
                                    color="teal"
                                    loading={isSubmitting}
                                    disabled={isSubmitting}
                                >
                                    Sign in
                                </Button>
                            </Form>
                        )}
                    </Formik>

                    <IdentityProviders/>
                    <p className="auth-switch">
                        New here? <Link to="/register">Create an account</Link>
                    </p>
                </Segment>

                <p className="auth-note">
                    Protected by reCAPTCHA. Google&apos;s <a href="https://policies.google.com/privacy">Privacy Policy</a> and <a href="https://policies.google.com/terms">Terms of Service</a> apply.
                </p>
            </Grid.Column>

            <Modal
                id="forgot-password"
                size="tiny"
                open={resetOpen}
                closeIcon
                onClose={() => setResetOpen(false)}
                closeOnDimmerClick={false}
            >
                <Modal.Header>Forgot password?</Modal.Header>
                <Modal.Content>
                    {emailSent ? (
                        <Message positive content="Check your inbox for a password reset link."/>
                    ) : (
                        <>
                            <p className="item-muted">
                                Enter your account email and we&apos;ll send you a reset link.
                            </p>

                            <Formik
                                initialValues={{ email: "" }}
                                validationSchema={forgotPasswordSchema}
                                onSubmit={async (values, actions) => {
                                    actions.setStatus(null);

                                    try {
                                        await axios.post("/api/forgot-password", values);
                                        setEmailSent(true);
                                    } catch(error) {
                                        actions.setStatus(
                                            typeof error.response?.data === "string"
                                                ? error.response.data
                                                : "Unable to send the email. Please try again."
                                        );
                                    }
                                }}
                            >
                                {({ isSubmitting, status }) => (
                                    <Form className={"ui form" + (status ? " error" : "")}>
                                        {status && (
                                            <Message error size="small" role="alert" content={status}/>
                                        )}

                                        <TextInput attributes={{
                                            name: "email",
                                            type: "email",
                                            label: "Email",
                                            placeholder: "you@example.com",
                                            autoComplete: "email"
                                        }}/>

                                        <div className="form-actions">
                                            <Button
                                                type="button"
                                                basic
                                                size="small"
                                                onClick={() => setResetOpen(false)}
                                            >
                                                Cancel
                                            </Button>
                                            <Button
                                                type="submit"
                                                color="teal"
                                                size="small"
                                                loading={isSubmitting}
                                                disabled={isSubmitting}
                                            >
                                                Send reset link
                                            </Button>
                                        </div>
                                    </Form>
                                )}
                            </Formik>
                        </>
                    )}
                </Modal.Content>

                {emailSent && (
                    <Modal.Actions>
                        <Button basic onClick={() => setResetOpen(false)}>Done</Button>
                    </Modal.Actions>
                )}
            </Modal>
        </Grid>
    );
}
