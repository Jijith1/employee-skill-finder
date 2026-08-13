import driver from "@/lib/cognodb";

const cleanSkillList = (skills) => {
  const items = Array.isArray(skills)
    ? skills
    : String(skills || "").split(/[,;\n]+/);

  const seen = new Set();
  const result = [];

  for (const item of items) {
    const skill = String(item || "").trim();

    if (!skill) continue;

    const key = skill.toLowerCase();

    if (seen.has(key)) continue;

    seen.add(key);
    result.push(skill);
  }

  return result;
};

const normalizeProject = (record) => ({
  id: String(record.get("id") || ""),
  name: String(
    record.get("name") || ""
  ).trim(),
  skills: cleanSkillList(
    record.get("skills") || []
  ),
});

export async function GET(request) {
  const session = driver.session();

  try {
    const { searchParams } =
      new URL(request.url);

    const limit = Math.min(
      Math.max(
        Number(
          searchParams.get("limit")
        ) || 10,
        1
      ),
      50
    );

    const offset = Math.max(
      Number(
        searchParams.get("offset")
      ) || 0,
      0
    );

    const result =
      await session.executeRead(
        (tx) =>
          tx.run(
            `
            MATCH (p:Project)

            WITH p
            ORDER BY
              toLower(p.name),
              p.id
            SKIP $offset
            LIMIT $limit

            OPTIONAL MATCH
              (p)-[:REQUIRES_SKILL]->(s:Skill)

            RETURN
              p.id AS id,
              p.name AS name,
              collect(DISTINCT s.name) AS skills
            `,
            {
              offset,
              limit,
            }
          )
      );

    const projects =
      result.records.map(
        normalizeProject
      );

    return Response.json({
      success: true,
      projects,
      hasMore:
        projects.length === limit,
    });
  } catch (error) {
    console.error(
      "GET PROJECTS ERROR:",
      error
    );

    return Response.json(
      {
        success: false,
        message:
          error?.message ||
          "Failed to fetch projects",
      },
      { status: 500 }
    );
  } finally {
    await session.close();
  }
}

export async function POST(request) {
  const session = driver.session();

  try {
    const body =
      await request.json();

    const name = String(
      body?.name || ""
    ).trim();

    const skills = cleanSkillList(
      body?.skills
    );

    if (!name) {
      return Response.json(
        {
          success: false,
          message:
            "Project name is required",
        },
        { status: 400 }
      );
    }

    if (!skills.length) {
      return Response.json(
        {
          success: false,
          message:
            "At least one skill is required",
        },
        { status: 400 }
      );
    }

    const id = crypto.randomUUID();

    const result =
      await session.executeWrite(
        async (tx) => {
          return tx.run(
            `
            CREATE (p:Project {
              id: $id,
              name: $name
            })

            WITH p

            UNWIND $skills AS skillName

            MERGE (s:Skill {
              name: skillName
            })

            MERGE
              (p)-[:REQUIRES_SKILL]->(s)

            WITH p

            OPTIONAL MATCH
              (p)-[:REQUIRES_SKILL]->(skill:Skill)

            RETURN
              p.id AS id,
              p.name AS name,
              collect(
                DISTINCT skill.name
              ) AS skills
            `,
            {
              id,
              name,
              skills,
            }
          );
        }
      );

    if (!result.records.length) {
      return Response.json(
        {
          success: false,
          message:
            "Failed to create project",
        },
        { status: 500 }
      );
    }

    const project =
      normalizeProject(
        result.records[0]
      );

    return Response.json(
      {
        success: true,
        project,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error(
      "CREATE PROJECT ERROR:",
      error
    );

    return Response.json(
      {
        success: false,
        message:
          error?.message ||
          "Failed to create project",
      },
      { status: 500 }
    );
  } finally {
    await session.close();
  }
}

export async function DELETE() {
  const session = driver.session();

  try {
    await session.executeWrite(
      async (tx) => {
        return tx.run(`
          MATCH (p:Project)
          DETACH DELETE p
        `);
      }
    );

    return Response.json({
      success: true,
      message:
        "All projects cleared",
    });
  } catch (error) {
    console.error(
      "CLEAR ALL PROJECTS ERROR:",
      error
    );

    return Response.json(
      {
        success: false,
        message:
          error?.message ||
          "Failed to clear projects",
      },
      { status: 500 }
    );
  } finally {
    await session.close();
  }
}