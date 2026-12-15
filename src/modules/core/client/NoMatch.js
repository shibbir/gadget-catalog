import React from "react";
import { Container, Icon, Header, Divider, Segment, Button } from "semantic-ui-react";
import ThemeToggle from "./components/ThemeToggle";

export default function NoMatch() {
    return (
        <Container>
            <div className="auth-theme-controls"><ThemeToggle/></div>
            <Divider hidden/>
            <Segment placeholder>
                <Header as="h1" icon size="medium">
                    <Icon name="search" color="teal"/>
                    Page not found
                    <Header.Subheader>This page may have moved or is no longer available.</Header.Subheader>
                </Header>
                <Segment.Inline>
                    <Button color="teal" size="small" href="/">Go to dashboard</Button>
                </Segment.Inline>
            </Segment>
        </Container>
    );
}
