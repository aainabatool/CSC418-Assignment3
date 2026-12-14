
pipeline {
    agent any

    triggers {
        githubPush()
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Build Docker Images') {
            steps {
                sh 'docker compose build'
            }
        }

        stage('Deploy Application and Browser') {
            steps {
                sh 'docker compose up -d backend frontend chrome'
            }
        }

        stage('Run Selenium Tests') {
            steps {
                sh 'docker compose run --rm tests'
            }
        }
    }

    post {
        always {
            script {
                def commitEmail = sh(
                    script: "git show -s --format='%ae' HEAD",
                    returnStdout: true
                ).trim()

                if (commitEmail) {
                    try {
                        emailext(
                            to: commitEmail,
                            subject: "CSC418 Build ${env.BUILD_NUMBER}: ${currentBuild.currentResult}",
                            body: """Hello,

Your GitHub push triggered the CSC418 Jenkins pipeline.

Build result: ${currentBuild.currentResult}
Build number: ${env.BUILD_NUMBER}
Build URL: ${env.BUILD_URL}

Regards,
CSC418 Jenkins"""
                        )
                    } catch (err) {
                        echo "Email notification could not be sent: ${err}"
                    }
                }
            }
        }
    }
}





