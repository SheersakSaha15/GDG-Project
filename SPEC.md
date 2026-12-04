The GDGC chapter runs recruitment and certificates on Google Forms and spreadsheets. Data is scattered, reviewers see each other's scores, and certificates are made by hand. This app replaces that with one system.

Goals: collect applications, let reviewers score them blind, generate certificates from templates.
Non-goals (for now): event pages, progress tracker, payments, mobile app.

Roles and their accessibility :-
Applicant: Submit an application, see their own status
Reviewer: See assigned applications, submit scores, see others' scores only after         submitting
Admin: Create roles and rubrics, manage reviewers, change statuses, create certificate templates

Features :-
As an applicant, I can apply for the web dev role and upload my resume link.
As a reviewer, I can score an applicant on each rubric criterion and leave a comment.
As an admin, I can upload a certificate design, place the name field, and generate certificates from a CSV.

Screens :-
A plain list: application form, applicant list, applicant detail with scoring panel, rubric setup, certificate editor. Rough sketches on paper are even better.

Data Model :-
users: id, name, email, role
applications: id, applicantId, position, answers, links, status
rubrics: id, position, criteria (list of name and max score)
scores: id, applicationId, reviewerId, scores per criterion, comment
certificateTemplates: id, imageUrl, fields (each with x, y, font, size, colour)

Tech Stack: React (Vite) + Firebase Auth + Firestore. 
Why: Google ecosystem fits GDGC, no backend to maintain, easy hosting.

Rules :-
Reviewers can't see others' scores until they've submitted their own.
Applicants can only read their own application.
No secrets in the repo.