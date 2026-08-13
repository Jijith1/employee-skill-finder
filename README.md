# Employee Skill Finder

Employee Skill Finder is a web application for finding employees based on the skills needed for a project.

You can create projects, add the skills required for each project, manage employees and their skills, check employee matches, and assign employees to projects.

## Features

- Create, edit and delete projects
- Add skills required for a project
- Create, edit and delete employees
- Add skills to employees
- Find employees based on project skills
- View matched skills and missing skills
- View skill match percentage
- Assign employees to projects
- Remove employees from projects
- Search employees and projects
- Light and dark mode
- Responsive UI
- Loading and empty states
- Error handling

## Tech Stack

- Next.js
- React
- Node.js
- Tailwind CSS
- CognoDB
- Neo4j JavaScript Driver
- Axios
- Lucide React

## Environment Variables

Create a `.env.local` file in the root of the project.

```env
COGNODB_URI=your-cognodb-uri
COGNODB_USERNAME=cognodb
COGNODB_PASSWORD=your-cognodb-password

NEXT_PUBLIC_API_URL=http://localhost:3000/api

```
## Getting Started

## Install dependencies

```bash
npm install

```


## Seed the Database

```bash
npm run seed

```