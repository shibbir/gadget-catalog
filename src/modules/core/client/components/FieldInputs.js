import React, { useId } from "react";
import { Field, ErrorMessage, useField } from "formik";
import { Dropdown, Form, Icon, Label } from "semantic-ui-react";
import { Editor } from "@tinymce/tinymce-react";
import { useTheme } from "../ThemeProvider";

export const TextInput = ({ attributes }) => {
    const [field, meta] = useField(attributes.name);
    const inputId = useId();
    const error = meta.touched && meta.error;
    return (
        <Form.Field required={attributes.required} error={Boolean(error)}>
            { attributes.label && <label htmlFor={inputId}>{attributes.label}</label> }
            <div className={attributes.icon ? "ui fluid left icon input" : "ui fluid input"}>
                {attributes.icon && <Icon name={attributes.icon}/>}
                <input {...field} value={field.value ?? ""} id={inputId} type={attributes.type}
                    placeholder={attributes.placeholder} autoComplete={attributes.autoComplete}
                    aria-label={attributes.label ? undefined : attributes.placeholder || attributes.name}
                    aria-invalid={Boolean(error)} aria-describedby={error ? inputId + "-error" : undefined}/>
            </div>
            {error && <Label basic color="red" pointing role="alert" id={inputId + "-error"}>{error}</Label>}
        </Form.Field>
    );
};

export const TextareaInput = ({ attributes }) => {
    return (
        <Form.Field required={attributes.required}>
            { attributes.label && <label>{attributes.label}</label> }

            { attributes.icon &&
                <div className="ui fluid input left icon">
                    <Icon name={attributes.icon}/>
                    <Field type={attributes.type} name={attributes.name} placeholder={attributes.placeholder} autoComplete={attributes.autoComplete } />
                </div>
            }

            { !attributes.icon &&
                <div className="ui fluid input">
                    <Field component="textarea" name={attributes.name} autoComplete={attributes.autoComplete }/>
                </div>
            }

            <ErrorMessage name={attributes.name}>
                {message => <Label basic color="red" pointing role="alert">{message}</Label>}
            </ErrorMessage>
        </Form.Field>
    );
};

export const RichEditorInput = ({ attributes }) => {
    const { theme } = useTheme();
    return (
        <Form.Field required={attributes.required}>
            { attributes.label && <label>{attributes.label}</label> }

            <Editor
                key={theme}
                apiKey={process.env.TINYCLOUD_API_KEY}
                value={attributes.value}
                init={{
                    skin: theme === "dark" ? "oxide-dark" : "oxide",
                    content_css: theme === "dark" ? "dark" : "default",
                    height: 280,
                    menubar: false,
                    plugins: [
                        'advlist', 'autolink', 'lists', 'link',
                        'anchor', 'visualblocks', 'code',
                        'insertdatetime', 'table'
                    ],
                    toolbar: 'blocks | ' +
                        'bold italic forecolor | ' +
                        'bullist numlist | ' +
                        'removeformat',
                    content_style: 'body { font-family:Helvetica,Arial,sans-serif; font-size:14px }',
                    placeholder: attributes.placeholder
                }}
                onEditorChange={(content) => {
                    attributes.setFieldValue(attributes.name, content);
                }}
            />
        </Form.Field>
    );
};

export const DropdownInput = ({ attributes }) => {
    const [, meta, helpers] = useField(attributes.name);
    const inputId = useId();
    const error = meta.touched && meta.error;
    const { label, required, ...dropdownProps } = attributes;
    return (
        <Form.Field required={required} error={Boolean(error)}>
            {label && <label id={inputId + "-label"}>{label}</label>}
            <Dropdown selection search {...dropdownProps} onBlur={() => helpers.setTouched(true)}
                aria-labelledby={label ? inputId + "-label" : undefined} aria-invalid={Boolean(error)}
                aria-describedby={error ? inputId + "-error" : undefined}/>
            {error && <Label basic color="red" pointing role="alert" id={inputId + "-error"}>{error}</Label>}
        </Form.Field>
    );
};

export const FileInput = ({ attributes }) => {
    const inputId = useId();
    return (
        <Form.Field required={attributes.required}>
            { attributes.label && <label htmlFor={inputId}>{attributes.label}</label> }

            <div className="ui input">
                <input id={inputId} type="file" name={attributes.name} multiple={attributes.multiple} accept="image/*" onChange={attributes.onChange}/>
            </div>

            <small>{attributes.info}</small>

            <ErrorMessage name={attributes.name}>
                {message => <Label basic color="red" pointing role="alert">{message}</Label>}
            </ErrorMessage>

        </Form.Field>
    );
};
