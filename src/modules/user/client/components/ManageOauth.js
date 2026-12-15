import React from "react";
import { useSelector, useDispatch } from "react-redux";
import { Button, Header, List } from "semantic-ui-react";
import { removeOauthProvider } from "../user.actions";

export default function ManageOauth() {
    const dispatch = useDispatch();
    const loggedInUser = useSelector(state => state.userReducer.loggedInUser);
    const providers = [
        { key: "google", name: "Google", icon: "google" },
        { key: "facebook", name: "Facebook", icon: "facebook" }
    ];
    const signInMethods = Number(Boolean(loggedInUser.local?.email)) +
        providers.filter(provider => loggedInUser[provider.key]?.email).length;

    const onRemoveOauthProvider = provider => {
        if(confirm("Are you sure?")) {
            dispatch(removeOauthProvider(provider));
        }
    }

    return (
        <div>
            <Header as="h2" size="tiny">Connected accounts</Header>

            <List divided relaxed>
                {providers.map(provider => (
                    <List.Item key={provider.key}>
                        <List.Icon name={provider.icon} verticalAlign="middle"/>
                        <List.Content>
                            <List.Header>{provider.name}</List.Header>
                            <List.Description className="account-email">
                                {loggedInUser[provider.key]?.email || "Not connected"}
                            </List.Description>
                            { loggedInUser[provider.key]?.email && <>
                                <Button color="red" size="mini" disabled={signInMethods < 2}
                                    onClick={() => onRemoveOauthProvider(provider.key)}>Disconnect</Button>
                                {signInMethods < 2 && <p className="item-muted">Keep at least one sign-in method connected.</p>}
                            </> }
                        </List.Content>
                    </List.Item>
                ))}
            </List>
        </div>
    );
}
