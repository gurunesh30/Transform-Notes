import os
from neo4j import GraphDatabase
from dotenv import load_dotenv
from datetime import datetime

# Load .env from the backend folder
env_path = os.path.join(os.path.dirname(__file__), '..', 'backend', '.env')
load_dotenv(dotenv_path=env_path)

NEO4J_URI = os.getenv("NEO4J_URI", "neo4j://127.0.0.1:7687")
NEO4J_USERNAME = os.getenv("NEO4J_USERNAME", "neo4j")
NEO4J_PASSWORD = os.getenv("NEO4J_PASSWORD", "")
NEO4J_DATABASE = os.getenv("NEO4J_DATABASE", "neo4j")


class Neo4jDatabase:
    def __init__(self):
        self.driver = None

    def connect(self):
        self.driver = GraphDatabase.driver(
            NEO4J_URI,
            auth=(NEO4J_USERNAME, NEO4J_PASSWORD)
        )
        self.driver.verify_connectivity()
        print(f"Connected to Neo4j at {NEO4J_URI}")

    def close(self):
        if self.driver:
            self.driver.close()

    def save_note(self, title: str, content: str, filename: str):
        """Save a transformed note to the database under a title."""
        with self.driver.session(database=NEO4J_DATABASE) as session:
            session.execute_write(self._create_note, title, content, filename)

    @staticmethod
    def _create_note(tx, title: str, content: str, filename: str):
        query = """
        MERGE (t:Title {name: $title})
        CREATE (n:Note {
            content: $content,
            filename: $filename,
            created_at: $created_at
        })
        CREATE (t)-[:HAS_NOTE]->(n)
        RETURN n
        """
        tx.run(query, title=title, content=content, filename=filename,
               created_at=datetime.now().isoformat())

    def search_notes_by_title(self, title: str):
        """Search for all notes under a given title (case-insensitive partial match)."""
        with self.driver.session(database=NEO4J_DATABASE) as session:
            return session.execute_read(self._find_notes, title)

    @staticmethod
    def _find_notes(tx, title: str):
        query = """
        MATCH (t:Title)-[:HAS_NOTE]->(n:Note)
        WHERE toLower(t.name) CONTAINS toLower($title)
        RETURN t.name AS title, n.content AS content, 
               n.filename AS filename, n.created_at AS created_at
        ORDER BY n.created_at DESC
        """
        result = tx.run(query, title=title)
        return [dict(record) for record in result]

    def get_all_titles(self):
        """Get all unique titles."""
        with self.driver.session(database=NEO4J_DATABASE) as session:
            return session.execute_read(self._get_titles)

    @staticmethod
    def _get_titles(tx):
        query = """
        MATCH (t:Title)-[:HAS_NOTE]->(n:Note)
        RETURN t.name AS title, count(n) AS note_count
        ORDER BY t.name
        """
        result = tx.run(query)
        return [dict(record) for record in result]


db = Neo4jDatabase()