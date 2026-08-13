import driver from "@/lib/cognodb";

export async function GET(request, { params }) {
  const session = driver.session();

  try {
    const { id } = await params;
    const projectId = String(id || "").trim();

    if (!projectId) {
      return Response.json(
        {
          success: false,
          message: "Project ID is required",
        },
        { status: 400 }
      );
    }

    const result = await session.run(
      `
      MATCH (p:Project {id: $projectId})

      OPTIONAL MATCH
        (p)-[:REQUIRES_SKILL]->(required:Skill)

      WITH
        p,
        collect(DISTINCT required) AS requiredSkills

      MATCH (e:Employee)

      OPTIONAL MATCH
        (e)-[:HAS_SKILL]->(skill:Skill)

      WITH
        p,
        requiredSkills,
        e,
        collect(DISTINCT skill) AS employeeSkills

      OPTIONAL MATCH
        (e)-[assignment:ASSIGNED_TO]->(assignedProject:Project)

      WITH
        p,
        e,
        requiredSkills,
        employeeSkills,

        count(
          CASE
            WHEN assignedProject.id = p.id
            THEN assignment
          END
        ) > 0 AS assigned

      WITH
        e,
        requiredSkills,
        employeeSkills,
        assigned,

        [
          requiredSkill IN requiredSkills
          WHERE any(
            employeeSkill IN employeeSkills
            WHERE
              employeeSkill IS NOT NULL
              AND requiredSkill IS NOT NULL
              AND toLower(employeeSkill.name) =
                  toLower(requiredSkill.name)
          )
        ] AS matchedSkills

      WITH
        e,
        requiredSkills,
        employeeSkills,
        assigned,
        matchedSkills,

        CASE
          WHEN size(requiredSkills) = 0
          THEN 0
          ELSE round(
            100.0 *
            size(matchedSkills) /
            size(requiredSkills)
          )
        END AS matchPercentage

      WHERE
        assigned = true
        OR matchPercentage > 0

      RETURN
        e.id AS id,
        e.name AS name,

        [
          skill IN employeeSkills
          WHERE skill IS NOT NULL
          | skill.name
        ] AS skills,

        [
          skill IN matchedSkills
          | skill.name
        ] AS matchedSkills,

        [
          requiredSkill IN requiredSkills
          WHERE NOT any(
            employeeSkill IN employeeSkills
            WHERE
              employeeSkill IS NOT NULL
              AND requiredSkill IS NOT NULL
              AND toLower(employeeSkill.name) =
                  toLower(requiredSkill.name)
          )
          | requiredSkill.name
        ] AS missingSkills,

        matchPercentage AS matchPercentage,
        assigned AS assigned

      ORDER BY
        assigned DESC,
        matchPercentage DESC,
        name
      `,
      {
        projectId,
      }
    );

    const matches = result.records.map((record) => ({
      id: String(record.get("id") || ""),
      name: String(record.get("name") || ""),
      skills: record.get("skills") || [],
      matchedSkills: record.get("matchedSkills") || [],
      missingSkills: record.get("missingSkills") || [],
      matchPercentage:
        Number(record.get("matchPercentage")) || 0,
      assigned: record.get("assigned") === true,
    }));

    return Response.json({
      success: true,
      matches,
    });
  } catch (error) {
    console.error("MATCH ERROR:", error);

    return Response.json(
      {
        success: false,
        message:
          error?.message ||
          "Failed to find matching employees",
      },
      { status: 500 }
    );
  } finally {
    await session.close();
  }
}