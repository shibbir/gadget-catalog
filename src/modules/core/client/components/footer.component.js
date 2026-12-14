import React from "react";
import { Container, Icon, List, Segment } from "semantic-ui-react";

const technologies = [
    { name: "Express", icon: "express", url: "https://expressjs.com" },
    { name: "Jest", icon: "jest", url: "https://jestjs.io" },
    { name: "MongoDB", icon: "mongodb", url: "https://www.mongodb.com" },
    { name: "Passport", icon: "passport", url: "https://www.passportjs.org" },
    { name: "React", icon: "react", url: "https://react.dev" },
    { name: "Redux", icon: "redux", url: "https://redux.js.org" },
    { name: "Webpack", icon: "webpack", url: "https://webpack.js.org" }
];

export default function Footer() {
    return (
        <Container>
            <Segment as="footer" className="site-footer">
                <div className="footer-content">
                    <div className="footer-identity">
                        <span className="footer-title">Gadget Catalog</span>
                        <span className="item-muted">
                            by <a href="https://shibbir.io">Shibbir Ahmed</a>
                        </span>
                    </div>
                    <List horizontal inverted className="footer-links">
                        <List.Item>
                            <Icon name="github" aria-hidden="true"/>
                            <List.Content><a href="https://github.com/shibbir/gadget-catalog">GitHub</a></List.Content>
                        </List.Item>
                        <List.Item>
                            <Icon name="bug" aria-hidden="true"/>
                            <List.Content><a href="https://github.com/shibbir/gadget-catalog/issues">Report an issue</a></List.Content>
                        </List.Item>
                        <List.Item>
                            <Icon name="balance scale" aria-hidden="true"/>
                            <List.Content><a rel="license" href="https://github.com/shibbir/gadget-catalog/blob/master/LICENSE">MIT License</a></List.Content>
                        </List.Item>
                    </List>
                </div>
                <div className="footer-stack">
                    <span className="footer-stack-caption">Built with</span>
                    <ul className="footer-technologies" aria-label="Technologies used">
                        {technologies.map(technology => (
                            <li key={technology.icon}>
                                <a href={technology.url}>
                                    <img
                                        src={`/images/technology/${technology.icon}.svg`}
                                        className={`technology-${technology.icon}`}
                                        alt=""
                                        width="18"
                                        height="18"
                                    />
                                    <span>{technology.name}</span>
                                </a>
                            </li>
                        ))}
                    </ul>
                </div>
            </Segment>
        </Container>
    );
}
