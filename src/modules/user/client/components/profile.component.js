import React from "react";
import { useSelector } from "react-redux";
import { Grid, Header, Label, Message, Segment } from "semantic-ui-react";
import ManageOauth from "./ManageOauth";
import ChangePassword from "./ChangePassword";

export default function Profile() {
    const user = useSelector(state => state.userReducer.loggedInUser);

    return (
        <>
            <div className="collection-header">
                <Header as="h1" size="medium">
                    My profile
                    <Header.Subheader>{user.name} · {user.local?.email || user.google?.email || user.facebook?.email}</Header.Subheader>
                </Header>
                <Label basic>{user.isAdmin ? "Administrator" : "Member"}</Label>
            </div>
            <Grid columns={2} stackable>
                <Grid.Column>
                    <Segment className="settings-panel">
                        {user.local?.email ? <ChangePassword/> : <>
                            <Header as="h2" size="tiny">Password</Header>
                            <Message size="small">You sign in with a social account. Manage your password with that provider.</Message>
                        </>}
                    </Segment>
                </Grid.Column>

                <Grid.Column>
                    <Segment className="settings-panel"><ManageOauth/></Segment>
                </Grid.Column>
            </Grid>
        </>
    );
}
